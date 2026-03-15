'use client'

import { useState } from 'react'
import {
  LayoutDashboard,
  Search,
  Shield,
  MessageSquare,
  Radar,
  Trash2,
  Settings,
  Menu,
  X,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import { useIsMobile } from '@/hooks/use-mobile'

type SidebarProps = {
  activeView: string
  onViewChange: (view: string) => void
}

type NavItem = {
  id: string
  label: string
  icon: React.ReactNode
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-5 w-5" /> },
  { id: 'shadow-scan', label: 'Shadow Scan', icon: <Search className="h-5 w-5" /> },
  { id: 'permissions', label: 'Permissions', icon: <Shield className="h-5 w-5" /> },
  { id: 'social-cleanup', label: 'Social Cleanup', icon: <MessageSquare className="h-5 w-5" /> },
  { id: 'breach-radar', label: 'Breach Radar', icon: <Radar className="h-5 w-5" /> },
  { id: 'deletion-bot', label: 'Deletion Bot', icon: <Trash2 className="h-5 w-5" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="h-5 w-5" /> },
]

export function Sidebar({ activeView, onViewChange }: SidebarProps) {
  const isMobile = useIsMobile()
  const [open, setOpen] = useState(false)

  const handleSelect = (view: string) => {
    onViewChange(view)
    setOpen(false)
  }

  const sidebarContent = (
    <div className="h-full w-64 border-r border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 flex flex-col">
      <div className="p-6 border-b border-border">
        <h1 className="text-xl font-bold">DigiTrails</h1>
        <p className="text-xs text-muted-foreground mt-1">
          Own your digital footprint
        </p>
      </div>

      <div className="flex-1 p-4 space-y-2">
        {navItems.map((item) => {
          const isActive = activeView === item.id
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item.id)}
              className={cn(
                'w-full flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-all duration-200',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'hover:bg-secondary text-foreground'
              )}
            >
              {item.icon}
              <span className="font-medium">{item.label}</span>
            </button>
          )
        })}
      </div>

      <div className="p-4 border-t border-border">
        <div className="rounded-xl bg-secondary/50 border border-border p-4">
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <span className="text-sm font-medium">Privacy Mode Active</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Login-only mode is currently enabled while APIs are being configured.
          </p>
        </div>
      </div>
    </div>
  )

  if (!isMobile) {
    return <aside className="fixed inset-y-0 left-0 z-40">{sidebarContent}</aside>
  }

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-border bg-background/95 backdrop-blur flex items-center justify-between px-4">
        <div>
          <h1 className="font-bold">DigiTrails</h1>
          <p className="text-[10px] text-muted-foreground">
            Own your digital footprint
          </p>
        </div>

        <button
          onClick={() => setOpen((prev) => !prev)}
          className="h-10 w-10 rounded-lg border border-border flex items-center justify-center"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm pt-16">
          {sidebarContent}
        </div>
      )}
    </>
  )
}