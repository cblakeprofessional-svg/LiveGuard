'use client'

import { useState } from 'react'
import { Settings, Database, Key, ToggleLeft, ToggleRight, Shield, Bell, Eye, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface SettingToggleProps {
  label: string
  description: string
  enabled: boolean
  onToggle: () => void
}

function SettingToggle({ label, description, enabled, onToggle }: SettingToggleProps) {
  return (
    <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border">
      <div>
        <p className="font-medium">{label}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <button onClick={onToggle} className="text-primary">
        {enabled ? (
          <ToggleRight className="h-8 w-8" />
        ) : (
          <ToggleLeft className="h-8 w-8 text-muted-foreground" />
        )}
      </button>
    </div>
  )
}

export function SettingsView() {
  const [settings, setSettings] = useState({
    aiModules: true,
    gamification: true,
    socialCleanup: true,
    shadowScan: true,
    realTimeAlerts: true,
    dataCollection: false
  })

  const [demoMode, setDemoMode] = useState(true)

  const toggleSetting = (key: keyof typeof settings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Settings className="h-6 w-6 text-primary" />
        <h2 className="text-2xl font-bold">Settings</h2>
      </div>

      {/* Demo Mode Notice */}
      <div className="glass-card rounded-xl p-5 border-primary/30 neon-glow-sm">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-lg bg-primary/10">
            <Eye className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-lg">Demo Mode Active</h3>
            <p className="text-sm text-muted-foreground mt-1">
              DigiTrails is running in demo mode with simulated data. Connect your accounts to start managing your real digital footprint.
            </p>
            <div className="flex items-center gap-2 mt-3">
              <Button 
                variant={demoMode ? "default" : "outline"} 
                size="sm"
                onClick={() => setDemoMode(true)}
                className={cn(demoMode && 'neon-glow-sm')}
              >
                Demo Mode
              </Button>
              <Button 
                variant={!demoMode ? "default" : "outline"} 
                size="sm"
                onClick={() => setDemoMode(false)}
              >
                Live Mode
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Database Connection */}
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Database className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Database Connection</h3>
        </div>
        <div className="space-y-4">
          <div>
            <label className="text-sm text-muted-foreground">Supabase URL</label>
            <Input 
              type="text" 
              placeholder="https://your-project.supabase.co"
              className="mt-1 bg-secondary border-border"
              disabled={demoMode}
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground">Supabase Anon Key</label>
            <Input 
              type="password" 
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
              className="mt-1 bg-secondary border-border"
              disabled={demoMode}
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-neon-yellow" />
            <span className="text-sm text-muted-foreground">
              {demoMode ? 'Using mock data' : 'Not connected'}
            </span>
          </div>
        </div>
      </div>

      {/* API Keys */}
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Key className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">API Integrations</h3>
        </div>
        <div className="space-y-4">
          <div>
            <label className="text-sm text-muted-foreground">Have I Been Pwned API Key</label>
            <Input 
              type="password" 
              placeholder="Enter API key for breach detection"
              className="mt-1 bg-secondary border-border"
              disabled={demoMode}
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground">Social Media API Keys</label>
            <Input 
              type="password" 
              placeholder="Enter combined API key"
              className="mt-1 bg-secondary border-border"
              disabled={demoMode}
            />
          </div>
        </div>
      </div>

      {/* Feature Toggles */}
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Shield className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Feature Toggles</h3>
        </div>
        <div className="space-y-3">
          <SettingToggle
            label="AI Modules"
            description="Enable AI-powered analysis and recommendations"
            enabled={settings.aiModules}
            onToggle={() => toggleSetting('aiModules')}
          />
          <SettingToggle
            label="Gamification"
            description="Enable cleanup challenges and point system"
            enabled={settings.gamification}
            onToggle={() => toggleSetting('gamification')}
          />
          <SettingToggle
            label="Social Cleanup"
            description="Scan and flag risky social media posts"
            enabled={settings.socialCleanup}
            onToggle={() => toggleSetting('socialCleanup')}
          />
          <SettingToggle
            label="Shadow Scan"
            description="Discover accounts linked to your email"
            enabled={settings.shadowScan}
            onToggle={() => toggleSetting('shadowScan')}
          />
        </div>
      </div>

      {/* Privacy & Notifications */}
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Privacy & Notifications</h3>
        </div>
        <div className="space-y-3">
          <SettingToggle
            label="Real-time Alerts"
            description="Get notified immediately about new breaches"
            enabled={settings.realTimeAlerts}
            onToggle={() => toggleSetting('realTimeAlerts')}
          />
          <SettingToggle
            label="Data Collection"
            description="Allow anonymous usage data to improve DigiTrails"
            enabled={settings.dataCollection}
            onToggle={() => toggleSetting('dataCollection')}
          />
        </div>
      </div>

      {/* Danger Zone */}
      <div className="glass-card rounded-xl p-5 border-neon-red/30">
        <div className="flex items-center gap-2 mb-4">
          <Trash2 className="h-5 w-5 text-neon-red" />
          <h3 className="text-lg font-semibold text-neon-red">Danger Zone</h3>
        </div>
        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 rounded-lg bg-neon-red/5 border border-neon-red/20">
            <div>
              <p className="font-medium">Clear All Data</p>
              <p className="text-sm text-muted-foreground">Remove all scanned data and reset DigiTrails</p>
            </div>
            <Button variant="destructive" size="sm">
              Clear Data
            </Button>
          </div>
          <div className="flex items-center justify-between p-4 rounded-lg bg-neon-red/5 border border-neon-red/20">
            <div>
              <p className="font-medium">Delete Account</p>
              <p className="text-sm text-muted-foreground">Permanently delete your DigiTrails account</p>
            </div>
            <Button variant="destructive" size="sm">
              Delete
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
