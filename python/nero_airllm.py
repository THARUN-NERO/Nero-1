#!/usr/bin/env python3
"""
Nero AirLLM Service (v2 - Security Hardened)
Layer-wise inference for memory-efficient local LLM usage.

This script runs as a subprocess managed by the Tauri backend.
Communication via stdin/stdout JSON protocol.

Security:
- Input validation for all commands
- HF token from environment (never hardcoded)
- Disk space checks before downloads
- No shell=True, no eval, no pickle
"""

import sys
import json
import os
import platform
import shutil
import time
from pathlib import Path
from typing import Optional, Dict, Any, Set

# Lazy imports
psutil = None
_model = None
_model_id = None

# ============================================================================
# SECURITY: Input Validation
# ============================================================================

ALLOWED_ACTIONS: Set[str] = {
    'ping', 'check_installation', 'get_hardware_info', 
    'list_models', 'curate', 'load_model', 'cleanup_cache',
    'check_disk_space', 'auto_compression'
}

MAX_CODE_LENGTH = 500_000  # 500KB max code input
MAX_VISION_LENGTH = 10_000
MAX_TOKENS_LIMIT = 8192

def validate_command(cmd: dict) -> tuple[bool, str]:
    """Validate incoming command for security."""
    if not isinstance(cmd, dict):
        return False, "Command must be a dictionary"
    
    action = cmd.get('action')
    if action is None:
        return False, "Missing 'action' field"
    if action not in ALLOWED_ACTIONS:
        return False, f"Unknown action: {action}"
    
    # Validate code field (no injection risk, just length)
    if 'code' in cmd:
        if not isinstance(cmd['code'], str):
            return False, "'code' must be a string"
        if len(cmd['code']) > MAX_CODE_LENGTH:
            return False, f"Code too large (max {MAX_CODE_LENGTH} chars)"
    
    # Validate vision field
    if 'vision' in cmd:
        if not isinstance(cmd['vision'], str):
            return False, "'vision' must be a string"
        if len(cmd['vision']) > MAX_VISION_LENGTH:
            return False, f"Vision too long (max {MAX_VISION_LENGTH} chars)"
    
    # Validate max_tokens
    if 'max_tokens' in cmd:
        if not isinstance(cmd['max_tokens'], int):
            return False, "'max_tokens' must be an integer"
        if cmd['max_tokens'] < 1 or cmd['max_tokens'] > MAX_TOKENS_LIMIT:
            return False, f"'max_tokens' must be 1-{MAX_TOKENS_LIMIT}"
    
    # Validate model_tier
    if 'model_tier' in cmd:
        if cmd['model_tier'] not in {'tiny', 'small', 'medium', 'large'}:
            return False, "Invalid model_tier"
    
    # Validate compression
    if 'compression' in cmd and cmd['compression'] is not None:
        if cmd['compression'] not in {'4bit', '8bit'}:
            return False, "Invalid compression (use '4bit', '8bit', or null)"
    
    return True, "ok"

# ============================================================================
# HARDWARE & DISK UTILITIES
# ============================================================================

def _get_psutil():
    global psutil
    if psutil is None:
        import psutil as ps
        psutil = ps
    return psutil

def get_hardware_info() -> Dict[str, Any]:
    """Detect system hardware for model recommendations."""
    ps = _get_psutil()
    info = {
        "ram_gb": round(ps.virtual_memory().total / (1024**3), 1),
        "available_ram_gb": round(ps.virtual_memory().available / (1024**3), 1),
        "cpu_count": ps.cpu_count() or 1,
        "platform": platform.system(),
        "gpu_available": False,
        "gpu_vram_gb": 0.0,
    }
    
    # Try to detect GPU
    try:
        import torch
        if torch.cuda.is_available():
            info["gpu_available"] = True
            info["gpu_vram_gb"] = round(
                torch.cuda.get_device_properties(0).total_memory / (1024**3), 1
            )
            info["gpu_name"] = torch.cuda.get_device_name(0)
    except ImportError:
        pass
    
    return info


def check_disk_space(required_gb: float = 5.0) -> Dict[str, Any]:
    """Check available disk space for model downloads."""
    cache_dir = Path.home() / ".cache" / "huggingface"
    cache_dir.mkdir(parents=True, exist_ok=True)
    
    total, used, free = shutil.disk_usage(cache_dir)
    free_gb = free / (1024**3)
    
    return {
        "sufficient": free_gb >= required_gb,
        "available_gb": round(free_gb, 1),
        "required_gb": required_gb,
        "cache_path": str(cache_dir),
    }


def auto_select_compression(hardware: Dict[str, Any]) -> Optional[str]:
    """Auto-select compression based on hardware constraints."""
    vram = hardware.get('gpu_vram_gb', 0)
    ram = hardware.get('ram_gb', 4)
    
    if vram < 4 and ram < 8:
        return '4bit'  # Aggressive compression for low-end
    elif vram < 8 or ram < 12:
        return '8bit'  # Moderate compression
    return None  # Full precision OK


def get_recommended_model(hardware: Dict[str, Any]) -> str:
    """Recommend model tier based on hardware."""
    vram = hardware.get("gpu_vram_gb", 0)
    ram = hardware.get("ram_gb", 4)
    
    # With AirLLM layer-wise, we can run larger models on small VRAM
    if vram >= 4 or ram >= 16:
        return "medium"
    elif vram >= 2 or ram >= 8:
        return "small"
    else:
        return "tiny"


def cleanup_cache(max_age_days: int = 30) -> Dict[str, Any]:
    """Delete cached model shards older than N days."""
    cache_dir = Path.home() / ".cache" / "huggingface" / "hub"
    
    if not cache_dir.exists():
        return {"cleaned_models": 0, "freed_gb": 0}
    
    cleaned = 0
    freed_bytes = 0
    now = time.time()
    
    for model_dir in cache_dir.iterdir():
        if model_dir.is_dir() and model_dir.name.startswith("models--"):
            mtime = model_dir.stat().st_mtime
            age_days = (now - mtime) / 86400
            
            if age_days > max_age_days:
                # Calculate size before deletion
                size = sum(f.stat().st_size for f in model_dir.rglob("*") if f.is_file())
                try:
                    shutil.rmtree(model_dir)
                    cleaned += 1
                    freed_bytes += size
                except Exception:
                    pass  # Skip if can't delete
    
    return {
        "cleaned_models": cleaned,
        "freed_gb": round(freed_bytes / (1024**3), 2),
    }

# ============================================================================
# MODEL REGISTRY & LOADING
# ============================================================================

MODEL_REGISTRY = {
    "tiny": {
        "id": "TinyLlama/TinyLlama-1.1B-Chat-v1.0",
        "name": "TinyLlama 1.1B",
        "size_gb": 2.2,
        "ram_required": 2,
        "gated": False,
    },
    "small": {
        "id": "microsoft/Phi-2",
        "name": "Phi-2 (2.7B)",
        "size_gb": 5.5,
        "ram_required": 4,
        "gated": False,
    },
    "medium": {
        "id": "mistralai/Mistral-7B-Instruct-v0.2",
        "name": "Mistral 7B Instruct",
        "size_gb": 14,
        "ram_required": 4,
        "gated": False,
    },
    "large": {
        "id": "meta-llama/Llama-2-70b-hf",
        "name": "Llama 2 70B",
        "size_gb": 130,
        "ram_required": 4,
        "gated": True,
        "note": "Requires HuggingFace token"
    },
}


def get_hf_token() -> Optional[str]:
    """Get HuggingFace token from environment (secure)."""
    # Check multiple env vars in priority order
    for var in ['HF_TOKEN', 'HUGGINGFACE_TOKEN', 'HUGGING_FACE_HUB_TOKEN']:
        token = os.environ.get(var)
        if token:
            return token
    return None


def load_model(model_tier: str = "small", compression: Optional[str] = None):
    """Load model with AirLLM layer-wise inference."""
    global _model, _model_id
    
    model_info = MODEL_REGISTRY.get(model_tier, MODEL_REGISTRY["small"])
    model_id = model_info["id"]
    
    if _model is not None and _model_id == model_id:
        return _model
    
    # Check if gated model needs token
    if model_info.get("gated"):
        token = get_hf_token()
        if not token:
            raise RuntimeError(
                f"Model '{model_id}' is gated. Set HF_TOKEN environment variable."
            )
    
    # Check disk space
    disk = check_disk_space(model_info["size_gb"] * 1.2)  # 20% buffer
    if not disk["sufficient"]:
        raise RuntimeError(
            f"Insufficient disk space: need {disk['required_gb']}GB, "
            f"have {disk['available_gb']}GB"
        )
    
    try:
        from airllm import AutoModel
        
        # Determine compression level
        comp = None
        if compression == "4bit":
            comp = "4bit"
        elif compression == "8bit":
            comp = "8bit"
        
        # Build kwargs
        kwargs = {"compression": comp}
        if model_info.get("gated"):
            kwargs["token"] = get_hf_token()
        
        # Load with layer-wise inference
        _model = AutoModel.from_pretrained(model_id, **kwargs)
        _model_id = model_id
        
        return _model
        
    except ImportError:
        raise RuntimeError("AirLLM not installed. Run: pip install airllm")
    except Exception as e:
        raise RuntimeError(f"Failed to load model {model_id}: {e}")

# ============================================================================
# CODE CURATION
# ============================================================================

def curate_code(
    code: str,
    vision: str,
    model_tier: str = "small",
    compression: Optional[str] = None,
    max_tokens: int = 2048,
) -> Dict[str, Any]:
    """Curate code using local LLM."""
    model = load_model(model_tier, compression)
    
    prompt = f"""You are Nero, an AI code curator. Your job is to organize and structure code.

USER'S VISION: {vision}

CODE TO CURATE:
```
{code[:50000]}
```

TASK:
1. Analyze the code structure
2. Identify gaps and missing pieces
3. Suggest file organization
4. Provide necessary fixes or improvements

Respond with structured JSON:
{{"files": [{{"path": "...", "content": "...", "description": "..."}}], "summary": "...", "gaps": "..."}}
"""

    try:
        import re
        
        # Generate with AirLLM (layer-by-layer)
        input_tokens = model.tokenizer(prompt, return_tensors="pt")
        
        # Handle device placement
        input_ids = input_tokens['input_ids']
        if hasattr(model, 'device') and str(model.device).startswith('cuda'):
            input_ids = input_ids.cuda()
        
        generation_output = model.generate(
            input_ids,
            max_new_tokens=max_tokens,
            use_cache=True,
            return_dict_in_generate=True,
        )
        
        output = model.tokenizer.decode(generation_output.sequences[0])
        
        # Try to parse JSON from output
        json_match = re.search(r'\{[\s\S]*\}', output)
        if json_match:
            try:
                result = json.loads(json_match.group())
                return {"success": True, "result": result}
            except json.JSONDecodeError:
                pass
        
        # Return raw output if no valid JSON
        return {
            "success": True,
            "result": {
                "raw_output": output,
                "summary": "Generated response (non-JSON format)",
            }
        }
        
    except Exception as e:
        return {"success": False, "error": str(e)}


def check_installation() -> Dict[str, Any]:
    """Check if AirLLM and dependencies are properly installed."""
    status = {
        "airllm": False,
        "torch": False,
        "transformers": False,
        "bitsandbytes": False,
        "cuda_available": False,
        "ready": False,
    }
    
    try:
        import airllm
        status["airllm"] = True
        status["airllm_version"] = getattr(airllm, "__version__", "unknown")
    except ImportError:
        pass
    
    try:
        import torch
        status["torch"] = True
        status["torch_version"] = torch.__version__
        status["cuda_available"] = torch.cuda.is_available()
    except ImportError:
        pass
    
    try:
        import transformers
        status["transformers"] = True
        status["transformers_version"] = transformers.__version__
    except ImportError:
        pass
    
    try:
        import bitsandbytes
        status["bitsandbytes"] = True
    except ImportError:
        pass
    
    status["ready"] = all([
        status["airllm"],
        status["torch"],
        status["transformers"],
    ])
    
    return status


def list_downloaded_models(cache_dir: Optional[str] = None) -> list:
    """List models already downloaded to cache."""
    if cache_dir is None:
        cache_path = Path.home() / ".cache" / "huggingface" / "hub"
    else:
        cache_path = Path(cache_dir)
    
    models = []
    if cache_path.exists():
        for item in cache_path.iterdir():
            if item.is_dir() and item.name.startswith("models--"):
                model_id = item.name.replace("models--", "").replace("--", "/")
                size = sum(f.stat().st_size for f in item.rglob("*") if f.is_file())
                models.append({
                    "id": model_id,
                    "size_gb": round(size / (1024**3), 2),
                    "path": str(item),
                })
    
    return models

# ============================================================================
# COMMAND PROCESSING
# ============================================================================

def process_command(cmd: Dict[str, Any]) -> Dict[str, Any]:
    """Process a validated command from Tauri."""
    action = cmd.get("action")
    
    if action == "ping":
        return {"status": "ok", "message": "Nero AirLLM service ready"}
    
    elif action == "check_installation":
        return check_installation()
    
    elif action == "get_hardware_info":
        hw = get_hardware_info()
        hw["recommended_tier"] = get_recommended_model(hw)
        hw["recommended_compression"] = auto_select_compression(hw)
        return hw
    
    elif action == "check_disk_space":
        required = cmd.get("required_gb", 5.0)
        return check_disk_space(required)
    
    elif action == "auto_compression":
        hw = get_hardware_info()
        return {"compression": auto_select_compression(hw)}
    
    elif action == "list_models":
        return {
            "registry": MODEL_REGISTRY,
            "downloaded": list_downloaded_models(),
        }
    
    elif action == "cleanup_cache":
        max_age = cmd.get("max_age_days", 30)
        return cleanup_cache(max_age)
    
    elif action == "curate":
        return curate_code(
            code=cmd.get("code", ""),
            vision=cmd.get("vision", ""),
            model_tier=cmd.get("model_tier", "small"),
            compression=cmd.get("compression"),
            max_tokens=cmd.get("max_tokens", 2048),
        )
    
    elif action == "load_model":
        try:
            load_model(
                model_tier=cmd.get("model_tier", "small"),
                compression=cmd.get("compression"),
            )
            return {"success": True, "message": "Model loaded"}
        except Exception as e:
            return {"success": False, "error": str(e)}
    
    else:
        return {"error": f"Unknown action: {action}"}


def main():
    """Main loop - read JSON commands from stdin, write responses to stdout."""
    # Signal ready with version
    print(json.dumps({
        "status": "ready", 
        "version": "2.0.0",
        "security": "hardened"
    }), flush=True)
    
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        
        try:
            cmd = json.loads(line)
            
            # Validate before processing (security)
            valid, msg = validate_command(cmd)
            if not valid:
                print(json.dumps({"error": f"Validation failed: {msg}"}), flush=True)
                continue
            
            result = process_command(cmd)
            print(json.dumps(result), flush=True)
            
        except json.JSONDecodeError as e:
            print(json.dumps({"error": f"Invalid JSON: {e}"}), flush=True)
        except Exception as e:
            print(json.dumps({"error": str(e)}), flush=True)


if __name__ == "__main__":
    main()
