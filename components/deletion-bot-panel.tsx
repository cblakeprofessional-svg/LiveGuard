'use client'

import { useEffect, useState } from 'react'
import {
  Trash2,
  Mail,
  FileText,
  CheckCircle,
  Clock,
  AlertCircle,
  Send,
  Copy,
  Download,
  Shield,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PrivacyBanner } from '@/components/privacy-banner'
import type { DeletionRequest } from '@/lib/types'
import {
  createDeletionRequest,
  generateDeletionTemplate,
  listDeletionRequests,
  updateDeletionRequestStatus,
} from '@/services/deletion-requests.service'
import { emitDataChanged, subscribeToDataChanges } from '@/lib/data-events'

interface DeletionBotPanelProps {
  compact?: boolean
}

export function DeletionBotPanel({ compact = false }: DeletionBotPanelProps) {
  const [requests, setRequests] = useState<DeletionRequest[]>([])
  const [newCompany, setNewCompany] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [selectedRequest, setSelectedRequest] = useState<DeletionRequest | null>(null)
  const [showTemplate, setShowTemplate] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function loadRequests() {
    try {
      const data = await listDeletionRequests()
      setRequests(data)
    } catch {
      setRequests([])
    }
  }

  useEffect(() => {
    void loadRequests()

    return subscribeToDataChanges(() => {
      void loadRequests()
    })
  }, [])

  const displayRequests = compact ? requests.slice(0, 3) : requests

  const getStatusStyles = (status: DeletionRequest['status']) => {
    switch (status) {
      case 'completed':
        return {
          icon: <CheckCircle className="h-4 w-4" />,
          color: 'text-primary bg-primary/10',
          label: 'Completed',
        }
      case 'acknowledged':
        return {
          icon: <Mail className="h-4 w-4" />,
          color: 'text-warning bg-warning/10',
          label: 'Acknowledged',
        }
      case 'sent':
        return {
          icon: <Send className="h-4 w-4" />,
          color: 'text-blue-500 bg-blue-500/10',
          label: 'Sent',
        }
      case 'rejected':
        return {
          icon: <AlertCircle className="h-4 w-4" />,
          color: 'text-destructive bg-destructive/10',
          label: 'Rejected',
        }
      default:
        return {
          icon: <Clock className="h-4 w-4" />,
          color: 'text-muted-foreground bg-muted',
          label: 'Pending',
        }
    }
  }

  async function handleCreateRequest() {
    if (!newCompany.trim() || !newEmail.trim()) return

    setErrorMessage('')

    try {
      const created = await createDeletionRequest(newCompany.trim(), newEmail.trim())

      setRequests((prev) => [created, ...prev.filter((item) => item.id !== created.id)])
      setNewCompany('')
      setNewEmail('')

      emitDataChanged()
      await loadRequests()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not create deletion request.'
      )
    }
  }

  async function handleSendRequest(id: string) {
    setErrorMessage('')

    try {
      await updateDeletionRequestStatus(id, 'sent')
      emitDataChanged()
      await loadRequests()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not send request.'
      )
    }
  }

  function handleCopyTemplate(request: DeletionRequest) {
    navigator.clipboard.writeText(
      request.template ?? generateDeletionTemplate(request.company)
    )
  }

  function handleDownloadTemplate(request: DeletionRequest) {
    const text = request.template ?? generateDeletionTemplate(request.company)
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${request.company.replace(/\s+/g, '_').toLowerCase()}_deletion_request.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (compact && requests.length === 0) {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Trash2 className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Right to Be Forgotten</h3>
        </div>

        <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
          No deletion requests yet. Open this page to generate your first request.
        </div>
      </div>
    )
  }

  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Trash2 className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Right to Be Forgotten</h3>
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
            {requests.filter((r) => r.status !== 'completed').length} active
          </span>
        </div>

        {!compact && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Shield className="h-3.5 w-3.5 text-primary" />
            No account access needed
          </div>
        )}
      </div>

      {!compact && (
        <>
          <PrivacyBanner className="mb-4" />

          <div className="rounded-lg bg-secondary/50 border border-border p-4 mb-4">
            <h4 className="text-sm font-medium mb-3">Create Deletion Request</h4>

            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                placeholder="Company name"
                value={newCompany}
                onChange={(e) => setNewCompany(e.target.value)}
                className="flex-1"
              />

              <Input
                placeholder="Privacy email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="flex-1"
              />

              <Button onClick={handleCreateRequest} disabled={!newCompany || !newEmail}>
                <FileText className="h-4 w-4 mr-2" />
                Generate
              </Button>
            </div>

            <p className="text-xs text-muted-foreground mt-2">
              DigiTrails generates a deletion request template and saves it instantly.
            </p>
          </div>
        </>
      )}

      {errorMessage && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {showTemplate && selectedRequest && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-xl border border-border p-6 max-w-2xl w-full max-h-[80vh] overflow-auto">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold">Deletion Request Template</h4>
              <Button variant="ghost" size="sm" onClick={() => setShowTemplate(false)}>
                Close
              </Button>
            </div>

            <pre className="bg-secondary rounded-lg p-4 text-sm whitespace-pre-wrap font-mono mb-4">
              {selectedRequest.template ?? generateDeletionTemplate(selectedRequest.company)}
            </pre>

            <div className="flex gap-2">
              <Button
                onClick={() => handleCopyTemplate(selectedRequest)}
                className="flex-1 gap-2"
              >
                <Copy className="h-4 w-4" />
                Copy to Clipboard
              </Button>

              <Button
                variant="outline"
                className="gap-2"
                onClick={() => handleDownloadTemplate(selectedRequest)}
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {displayRequests.length === 0 ? (
          <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
            No deletion requests saved yet.
          </div>
        ) : (
          displayRequests.map((request) => {
            const styles = getStatusStyles(request.status)

            return (
              <div
                key={request.id}
                className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border hover:border-primary/30 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={cn(
                      'h-10 w-10 rounded-lg flex items-center justify-center',
                      styles.color
                    )}
                  >
                    {styles.icon}
                  </div>

                  <div>
                    <p className="font-medium">{request.company}</p>
                    <p className="text-xs text-muted-foreground">{request.email}</p>

                    {request.date_sent && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Sent: {request.date_sent}
                        {request.response_date && ` | Response: ${request.response_date}`}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={cn('text-xs px-2 py-1 rounded-full', styles.color)}>
                    {styles.label}
                  </span>

                  {request.status === 'pending' && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request)
                          setShowTemplate(true)
                        }}
                        className="text-primary hover:bg-primary/10"
                      >
                        View
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleSendRequest(request.id)}
                        className="text-primary hover:bg-primary/10"
                      >
                        Send
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}