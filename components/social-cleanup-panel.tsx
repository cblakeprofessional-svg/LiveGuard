'use client'

import { useEffect, useRef, useState } from 'react'
import {
  MessageSquare,
  Trash2,
  Archive,
  Eye,
  AlertTriangle,
  ThumbsUp,
  Minus,
  ThumbsDown,
  Upload,
  FileText,
  Shield,
  Sparkles,
  Link2,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SocialPost } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { PrivacyBanner } from '@/components/privacy-banner'
import {
  addManualSocialPost,
  importSocialFile,
  inferPlatformFromUrl,
  listSocialPosts,
  updateSocialPostStatus,
} from '@/services/social.service'
import { emitDataChanged, subscribeToDataChanges } from '@/lib/data-events'

interface SocialCleanupPanelProps {
  compact?: boolean
}

type ImportMethod = 'none' | 'upload'

function getPostUrl(post: SocialPost) {
  const raw = post.raw as Record<string, unknown>
  const value = raw?.postUrl
  return typeof value === 'string' ? value : ''
}

export function SocialCleanupPanel({ compact = false }: SocialCleanupPanelProps) {
  const [posts, setPosts] = useState<SocialPost[]>([])
  const [importMethod, setImportMethod] = useState<ImportMethod>('none')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [quickPlatform, setQuickPlatform] = useState('LinkedIn')
  const [quickText, setQuickText] = useState('')
  const [quickUrl, setQuickUrl] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)

  async function loadPosts() {
    try {
      const data = await listSocialPosts()
      setPosts(data)

      if (data.length > 0) {
        setImportMethod('upload')
      }
    } catch {
      setPosts([])
    }
  }

  useEffect(() => {
    void loadPosts()

    return subscribeToDataChanges(() => {
      void loadPosts()
    })
  }, [])

  const displayPosts = compact ? posts.slice(0, 3) : posts

  const getSentimentIcon = (sentiment: SocialPost['sentiment']) => {
    switch (sentiment) {
      case 'positive':
        return <ThumbsUp className="h-4 w-4 text-primary" />
      case 'neutral':
        return <Minus className="h-4 w-4 text-muted-foreground" />
      case 'negative':
        return <ThumbsDown className="h-4 w-4 text-warning" />
      default:
        return <AlertTriangle className="h-4 w-4 text-destructive" />
    }
  }

  const getRiskColor = (score: number) => {
    if (score >= 70) return 'text-destructive'
    if (score >= 40) return 'text-warning'
    return 'text-primary'
  }

  async function handleDelete(id: string) {
    await updateSocialPostStatus(id, 'deleted')
    emitDataChanged()
    await loadPosts()
  }

  async function handleArchive(id: string) {
    await updateSocialPostStatus(id, 'archived')
    emitDataChanged()
    await loadPosts()
  }

  async function handleIgnore(id: string) {
    await updateSocialPostStatus(id, 'ignored')
    emitDataChanged()
    await loadPosts()
  }

  async function handleQuickAnalyze() {
    setErrorMessage('')

    if (!quickText.trim() && !quickUrl.trim()) {
      setErrorMessage('Paste some post text or a post URL.')
      return
    }

    setIsAnalyzing(true)

    try {
      await addManualSocialPost(quickPlatform, quickText.trim(), quickUrl.trim())
      setQuickText('')
      setQuickUrl('')
      setImportMethod('upload')
      emitDataChanged()
      await loadPosts()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not analyze the post.'
      )
    } finally {
      setIsAnalyzing(false)
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setErrorMessage('')
    setIsAnalyzing(true)

    try {
      await importSocialFile(file)
      setImportMethod('upload')
      emitDataChanged()
      await loadPosts()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not import the file.'
      )
    } finally {
      setIsAnalyzing(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const getPlatformColor = (platform: string) => {
    const colors: Record<string, string> = {
      Twitter: 'bg-blue-500/10 text-blue-500 dark:text-blue-400',
      Facebook: 'bg-indigo-500/10 text-indigo-500 dark:text-indigo-400',
      Instagram: 'bg-pink-500/10 text-pink-500 dark:text-pink-400',
      LinkedIn: 'bg-sky-500/10 text-sky-500 dark:text-sky-400',
      X: 'bg-blue-500/10 text-blue-500 dark:text-blue-400',
      TikTok: 'bg-primary/10 text-primary',
    }

    return colors[platform] ?? 'bg-primary/10 text-primary'
  }

  if (compact && posts.length === 0) {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <MessageSquare className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Social Cleanup</h3>
        </div>

        <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
          No flagged posts yet. Open Social Cleanup to upload an export or paste a post URL.
        </div>
      </div>
    )
  }

  if (importMethod === 'none' && !compact) {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-6">
          <MessageSquare className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Social Cleanup</h3>
        </div>

        <PrivacyBanner variant="full" className="mb-6" />

        {isAnalyzing ? (
          <div className="text-center py-12">
            <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Analyzing content with AI...</p>
            <p className="text-xs text-muted-foreground mt-2">Processing your content now</p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="rounded-lg border border-border p-4 hover:border-primary/50 transition-colors">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Upload className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h5 className="font-medium">Upload Data Export</h5>
                    <p className="text-xs text-muted-foreground">JSON or CSV</p>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground mb-4">
                  Upload an export file from a social platform. DigiTrails will score each post and flag risky items.
                </p>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept=".json,.csv"
                  className="hidden"
                />

                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="outline"
                  className="w-full gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Select Export File
                </Button>
              </div>

              <div className="rounded-lg border border-border p-4 hover:border-primary/50 transition-colors">
                <div className="flex items-center gap-3 mb-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Sparkles className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h5 className="font-medium">Paste a Post Link or Text</h5>
                    <p className="text-xs text-muted-foreground">Link-only is allowed</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <select
                    value={quickPlatform}
                    onChange={(e) => setQuickPlatform(e.target.value)}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                  >
                    <option>LinkedIn</option>
                    <option>Twitter</option>
                    <option>Facebook</option>
                    <option>Instagram</option>
                    <option>X</option>
                    <option>TikTok</option>
                  </select>

                  <div className="relative">
                    <Link2 className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
                    <input
                      value={quickUrl}
                      onChange={(e) => {
                        const value = e.target.value
                        setQuickUrl(value)

                        const inferred = inferPlatformFromUrl(value)
                        if (inferred) {
                          setQuickPlatform(inferred)
                        }
                      }}
                      placeholder="Paste the post URL here..."
                      className="w-full rounded-md border border-border bg-background pl-10 pr-3 py-2 text-sm outline-none"
                    />
                  </div>

                  <textarea
                    value={quickText}
                    onChange={(e) => setQuickText(e.target.value)}
                    placeholder="Paste copied text or add notes about the linked post..."
                    className="min-h-[120px] w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none"
                  />

                  <Button
                    onClick={handleQuickAnalyze}
                    disabled={!quickText.trim() && !quickUrl.trim()}
                    className="w-full gap-2"
                  >
                    <Sparkles className="h-4 w-4" />
                    Analyze / Save Review Item
                  </Button>
                </div>
              </div>
            </div>

            {errorMessage && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                {errorMessage}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Social Cleanup</h3>
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
            {posts.filter((p) => p.sentiment === 'risky').length} risky posts
          </span>
        </div>

        {!compact && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="gap-2"
          >
            <Upload className="h-4 w-4" />
            Import
          </Button>
        )}
      </div>

      {!compact && (
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileUpload}
          accept=".json,.csv"
          className="hidden"
        />
      )}

      {errorMessage && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {displayPosts.length === 0 ? (
        <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
          No flagged posts remain.
        </div>
      ) : (
        <div className="space-y-3">
          {displayPosts.map((post) => {
            const postUrl = getPostUrl(post)

            return (
              <div
                key={post.id}
                className={cn(
                  'p-4 rounded-lg bg-secondary/50 border transition-all duration-300',
                  post.sentiment === 'risky'
                    ? 'border-destructive/30 hover:border-destructive/60'
                    : 'border-border hover:border-primary/30'
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={cn(
                          'text-xs px-2 py-0.5 rounded-full font-medium',
                          getPlatformColor(post.platform)
                        )}
                      >
                        {post.platform}
                      </span>

                      <span className="text-xs text-muted-foreground">
                        {new Date(post.post_date).toLocaleDateString()}
                      </span>
                    </div>

                    <p className="text-sm text-foreground/90 line-clamp-2">{post.content}</p>

                    {postUrl && (
                      <a
                        href={postUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 mt-2 text-xs text-primary hover:underline"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        Open linked post
                      </a>
                    )}

                    <div className="flex items-center gap-4 mt-3">
                      <div className="flex items-center gap-1.5">
                        {getSentimentIcon(post.sentiment)}
                        <span className="text-xs capitalize text-muted-foreground">
                          {post.sentiment}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn('text-xs font-medium', getRiskColor(post.risk_score))}
                        >
                          Risk: {post.risk_score}%
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleDelete(post.id)}
                      className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleArchive(post.id)}
                      className="h-8 w-8 p-0 text-warning hover:bg-warning/10"
                      title="Archive"
                    >
                      <Archive className="h-4 w-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleIgnore(post.id)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:bg-secondary"
                      title="Ignore"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
