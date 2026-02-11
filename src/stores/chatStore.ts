import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface Message {
    id: string
    role: 'user' | 'assistant'
    content: string
    timestamp: Date
    codeBlock?: {
        language: string
        code: string
        suggestedPath?: string
    }
}

interface Conversation {
    id: string
    projectId: string | null
    messages: Message[]
    createdAt: Date
}

interface ChatState {
    conversations: Conversation[]
    activeConversationId: string | null

    // Actions
    createConversation: (projectId: string | null) => string
    addMessage: (conversationId: string, message: Omit<Message, 'id' | 'timestamp'>) => void
    setActiveConversation: (id: string | null) => void
    getActiveConversation: () => Conversation | null
    clearConversation: (id: string) => void
}

export const useChatStore = create<ChatState>()(
    persist(
        (set, get) => ({
            conversations: [],
            activeConversationId: null,

            createConversation: (projectId) => {
                const id = crypto.randomUUID()
                const conversation: Conversation = {
                    id,
                    projectId,
                    messages: [],
                    createdAt: new Date(),
                }

                set((state) => ({
                    conversations: [...state.conversations, conversation],
                    activeConversationId: id,
                }))

                return id
            },

            addMessage: (conversationId, message) => {
                const newMessage: Message = {
                    ...message,
                    id: crypto.randomUUID(),
                    timestamp: new Date(),
                }

                set((state) => ({
                    conversations: state.conversations.map((conv) =>
                        conv.id === conversationId
                            ? { ...conv, messages: [...conv.messages, newMessage] }
                            : conv
                    ),
                }))
            },

            setActiveConversation: (id) => {
                set({ activeConversationId: id })
            },

            getActiveConversation: () => {
                const state = get()
                return state.conversations.find(c => c.id === state.activeConversationId) || null
            },

            clearConversation: (id) => {
                set((state) => ({
                    conversations: state.conversations.map((conv) =>
                        conv.id === id ? { ...conv, messages: [] } : conv
                    ),
                }))
            },
        }),
        {
            name: 'nero-chat-storage',
        }
    )
)
