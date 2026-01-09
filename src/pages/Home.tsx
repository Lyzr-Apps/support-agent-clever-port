import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import {
  Minimize2,
  X,
  Send,
  Headphones,
  Circle,
  User,
  AlertCircle
} from 'lucide-react'
import { cn } from '@/lib/utils'

// TypeScript interfaces from ACTUAL test response
interface SupportResult {
  answer: string
  sources: any[]
  confidence: 'low' | 'medium' | 'high'
  suggested_actions: string[]
  needs_human_support: boolean
}

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: Date
  confidence?: 'low' | 'medium' | 'high'
  suggested_actions?: string[]
  needs_human_support?: boolean
}

// Agent ID from workflow.json
const AGENT_ID = '69614596c57d451439d4cce2'

// Suggested topics for welcome section
const SUGGESTED_TOPICS = [
  'Pricing',
  'Features',
  'Getting Started',
  'Contact Us'
]

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Auto-scroll to latest message
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]')
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight
      }
    }
  }, [messages, loading])

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim() || loading) return

    setError(null)
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText.trim(),
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const result = await callAIAgent(messageText.trim(), AGENT_ID)

      if (result.success && result.response) {
        const agentResponse = result.response as NormalizedAgentResponse
        const supportResult = agentResponse.result as SupportResult

        const agentMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: supportResult.answer || 'I received your message.',
          timestamp: new Date(),
          confidence: supportResult.confidence,
          suggested_actions: supportResult.suggested_actions || [],
          needs_human_support: supportResult.needs_human_support
        }

        setMessages(prev => [...prev, agentMessage])
      } else {
        setError(result.error || 'Failed to get response')
      }
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(input)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage(input)
    }
  }

  const handleSuggestedTopic = (topic: string) => {
    sendMessage(`Tell me about ${topic}`)
  }

  const handleSuggestedAction = (action: string) => {
    sendMessage(action)
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl h-[700px] shadow-2xl rounded-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-lg">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-semibold text-lg">Support</h1>
              <div className="flex items-center gap-1.5 text-xs text-white/90">
                <Circle className="w-2 h-2 fill-green-400 text-green-400" />
                <span>Online</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20 h-8 w-8"
            >
              <Minimize2 className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20 h-8 w-8"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Messages Area */}
        <ScrollArea ref={scrollAreaRef} className="flex-1 p-6 bg-white">
          <div className="space-y-4">
            {/* Welcome Message */}
            {messages.length === 0 && (
              <div className="space-y-6">
                <div className="flex gap-3">
                  <div className="bg-blue-600 text-white p-2 rounded-full h-10 w-10 flex items-center justify-center flex-shrink-0">
                    <Headphones className="w-5 h-5" />
                  </div>
                  <div className="space-y-3">
                    <div className="bg-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 max-w-md">
                      <p className="text-gray-800 text-sm leading-relaxed">
                        Hi! How can we help you today?
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {SUGGESTED_TOPICS.map((topic) => (
                        <Button
                          key={topic}
                          variant="outline"
                          size="sm"
                          onClick={() => handleSuggestedTopic(topic)}
                          className="rounded-full border-gray-300 hover:border-blue-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                          {topic}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Conversation Messages */}
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  'flex gap-3',
                  message.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                )}
              >
                {/* Avatar */}
                <div
                  className={cn(
                    'p-2 rounded-full h-10 w-10 flex items-center justify-center flex-shrink-0',
                    message.role === 'agent'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-300 text-gray-700'
                  )}
                >
                  {message.role === 'agent' ? (
                    <Headphones className="w-5 h-5" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </div>

                {/* Message Content */}
                <div className="space-y-2 max-w-md">
                  <div
                    className={cn(
                      'rounded-2xl px-4 py-3',
                      message.role === 'agent'
                        ? 'bg-gray-100 text-gray-800 rounded-tl-sm'
                        : 'bg-blue-600 text-white rounded-tr-sm'
                    )}
                  >
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {message.content}
                    </p>
                  </div>

                  {/* Confidence Badge */}
                  {message.role === 'agent' && message.confidence && message.confidence !== 'high' && (
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-xs',
                          message.confidence === 'low'
                            ? 'border-orange-300 text-orange-700 bg-orange-50'
                            : 'border-yellow-300 text-yellow-700 bg-yellow-50'
                        )}
                      >
                        {message.confidence === 'low' ? 'Low Confidence' : 'Medium Confidence'}
                      </Badge>
                    </div>
                  )}

                  {/* Suggested Actions */}
                  {message.role === 'agent' && message.suggested_actions && message.suggested_actions.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs text-gray-500 font-medium">Suggested Actions:</p>
                      <div className="flex flex-col gap-1.5">
                        {message.suggested_actions.map((action, idx) => (
                          <Button
                            key={idx}
                            variant="outline"
                            size="sm"
                            onClick={() => handleSuggestedAction(action)}
                            className="text-left justify-start h-auto py-2 px-3 text-xs border-blue-200 hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700 whitespace-normal"
                          >
                            {action}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Human Support CTA */}
                  {message.role === 'agent' && message.needs_human_support && (
                    <div className="pt-1">
                      <Button
                        variant="default"
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-full"
                      >
                        <AlertCircle className="w-4 h-4 mr-2" />
                        Contact Human Support
                      </Button>
                    </div>
                  )}

                  {/* Timestamp */}
                  <p className="text-xs text-gray-400">
                    {message.timestamp.toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {loading && (
              <div className="flex gap-3">
                <div className="bg-blue-600 text-white p-2 rounded-full h-10 w-10 flex items-center justify-center flex-shrink-0">
                  <Headphones className="w-5 h-5" />
                </div>
                <div className="bg-gray-100 rounded-2xl rounded-tl-sm px-4 py-3">
                  <div className="flex gap-1 items-center">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  <span>{error}</span>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        <Separator />

        {/* Input Footer */}
        <form onSubmit={handleSubmit} className="p-4 bg-white">
          <div className="flex gap-2 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  if (e.target.value.length <= 500) {
                    setInput(e.target.value)
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type your question..."
                disabled={loading}
                rows={1}
                className="w-full resize-none rounded-lg border border-gray-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  minHeight: '44px',
                  maxHeight: '120px',
                  overflow: 'auto'
                }}
              />
              <div className="absolute bottom-2 right-2 text-xs text-gray-400">
                {input.length}/500
              </div>
            </div>
            <Button
              type="submit"
              disabled={!input.trim() || loading}
              className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg h-11 px-5 shadow-sm"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Press Enter to send, Shift+Enter for new line
          </p>
        </form>
      </Card>
    </div>
  )
}
