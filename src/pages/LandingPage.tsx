import { useEffect, useState } from 'react'
import {
  Apple,
  ArrowRight,
  Check,
  Download,
  ExternalLink,
  Mic2,
  MonitorDown,
  MoonStar,
  Palette,
  Smartphone,
  WifiOff,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { useTranslation } from '@/hooks/use-translation'
import type { Language } from '@/lib/i18n'
import { APP_RELEASE_VERSION, APP_VERSION } from '@/lib/version'
import { useUIStore } from '@/store/useUIStore'

const LANGUAGES: Language[] = ['tr', 'en', 'es']

const LANGUAGE_LABELS: Record<Language, string> = {
  tr: '🇹🇷 Türkçe (TR)',
  en: '🇬🇧 English (EN)',
  es: '🇪🇸 Español (ES)',
}

const RELEASES_API_URL = 'https://api.github.com/repos/bektasing/notistan/releases/latest'
const DIRECT_MACOS_URL = `https://github.com/bektasing/notistan/releases/latest/download/Notistan_${APP_RELEASE_VERSION}_aarch64.dmg`
const DIRECT_WINDOWS_URL = `https://github.com/bektasing/notistan/releases/latest/download/Notistan_${APP_RELEASE_VERSION}_x64-setup.exe`
const GOOGLE_PLAY_URL =
  'https://play.google.com/store/apps/details?id=com.bektasing.notistan&hl=tr'

interface ReleaseAsset {
  name: string
  browser_download_url: string
}

const DOWNLOAD_OPTIONS = [
  {
    id: 'macos',
    title: 'macOS',
    detailKey: 'landing.downloadMacDetail',
    extension: '.dmg',
    icon: Apple,
  },
  {
    id: 'windows',
    title: 'Windows',
    detailKey: 'landing.downloadWindowsDetail',
    extension: '.exe',
    icon: MonitorDown,
  },
  {
    id: 'android',
    title: 'Android',
    detailKey: 'landing.downloadAndroidDetail',
    extension: 'Google Play',
    icon: Smartphone,
  },
] as const

const FEATURES = [
  {
    titleKey: 'landing.featureVoiceTitle',
    descriptionKey: 'landing.featureVoiceDescription',
    icon: Mic2,
  },
  {
    titleKey: 'landing.featureThemesTitle',
    descriptionKey: 'landing.featureThemesDescription',
    icon: Palette,
  },
  {
    titleKey: 'landing.featureOfflineTitle',
    descriptionKey: 'landing.featureOfflineDescription',
    icon: WifiOff,
  },
] as const

export function LandingPage() {
  const { t, language } = useTranslation()
  const setLanguage = useUIStore((state) => state.setLanguage)
  const [downloadLinks, setDownloadLinks] = useState<{
    macos: string
    windows: string
    android: string
  }>({
    macos: DIRECT_MACOS_URL,
    windows: DIRECT_WINDOWS_URL,
    android: GOOGLE_PLAY_URL,
  })

  useEffect(() => {
    let active = true
    fetch(RELEASES_API_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((release: { assets?: ReleaseAsset[] } | null) => {
        if (!active || !release?.assets?.length) return
        const assets = release.assets
        const dmgArm = assets.find(
          (a) => a.name.endsWith('.dmg') && /aarch64|arm64/i.test(a.name),
        )
        const dmgAny = assets.find((a) => a.name.endsWith('.dmg'))
        const exeAsset = assets.find((a) => a.name.endsWith('.exe'))

        setDownloadLinks((prev) => ({
          ...prev,
          macos: (dmgArm ?? dmgAny)?.browser_download_url ?? prev.macos,
          windows: exeAsset?.browser_download_url ?? prev.windows,
        }))
      })
      .catch(() => {
        // Keep fallback release page links if GitHub API is unreachable
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="min-h-svh overflow-x-hidden bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:flex-nowrap sm:px-8 sm:py-5 lg:px-10">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label={t('landing.homeAria')}
        >
          <img src="/notistan-logo.png" alt="" className="size-8 object-contain" />
          <span className="text-lg font-semibold tracking-tight">Notistan</span>
        </Link>

        <div className="grid w-full grid-cols-1 gap-2 min-[360px]:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] sm:flex sm:w-auto sm:shrink-0 sm:items-center">
          <Select
            value={language}
            onValueChange={(value) => {
              if (value) setLanguage(value as Language)
            }}
          >
            <SelectTrigger
              className="w-full rounded-full sm:w-44"
              aria-label={t('landing.languageLabel')}
            >
              <SelectValue>
                {() => LANGUAGE_LABELS[language]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent align="end" alignItemWithTrigger={false}>
              <SelectGroup>
                {LANGUAGES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {LANGUAGE_LABELS[item]}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Button
            size="lg"
            render={<Link to="/app" />}
            className="w-full justify-center rounded-full px-4 sm:w-auto sm:px-5"
          >
            <span>{t('landing.openApp')}</span>
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>
      </header>

      <main>
        <section className="relative mx-auto grid min-h-[calc(100svh-5rem)] w-full max-w-7xl items-center gap-12 px-4 py-12 sm:gap-14 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 size-[32rem] -translate-x-1/2 rounded-full bg-primary/5 blur-3xl"
          />

          <div className="relative flex max-w-3xl flex-col items-start gap-7">
            <Badge variant="outline" className="h-7 gap-2 px-3">
              <MoonStar data-icon="inline-start" />
              {t('landing.heroEyebrow')}
            </Badge>

            <div className="flex flex-col gap-5">
              <h1 className="max-w-4xl text-3xl leading-[1.08] font-semibold tracking-[-0.04em] text-balance min-[360px]:text-4xl sm:text-6xl sm:leading-[1.05] sm:tracking-[-0.045em] lg:text-7xl">
                {t('landing.heroTitle')}
              </h1>
              <p className="max-w-2xl text-base leading-7 text-pretty text-muted-foreground sm:text-lg sm:leading-8">
                {t('landing.heroDescription')}
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button
                size="lg"
                render={<Link to="/app" />}
                className="h-11 rounded-full px-6"
              >
                {t('landing.heroPrimary')}
                <ArrowRight data-icon="inline-end" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                render={<a href="#indir" />}
                className="h-11 rounded-full px-6"
              >
                {t('landing.heroDownload')}
                <Download data-icon="inline-end" />
              </Button>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Check className="size-4" />
                {t('landing.benefitFree')}
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="size-4" />
                {t('landing.benefitOffline')}
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="size-4" />
                {t('landing.benefitSync')}
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
            <div className="absolute inset-8 rounded-full bg-primary/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-3xl border bg-card p-2 shadow-2xl">
              <div className="overflow-hidden rounded-2xl border bg-background">
                <div className="flex h-11 items-center gap-2 border-b px-4">
                  <span className="size-2.5 rounded-full bg-muted-foreground/30" />
                  <span className="size-2.5 rounded-full bg-muted-foreground/20" />
                  <span className="size-2.5 rounded-full bg-muted-foreground/10" />
                  <span className="ml-auto text-xs text-muted-foreground">Notistan</span>
                </div>
                <div className="grid min-h-96 grid-cols-[6.5rem_minmax(0,1fr)] sm:grid-cols-[10rem_minmax(0,1fr)]">
                  <div className="flex flex-col gap-4 border-r bg-muted/30 p-3 sm:p-4">
                    <div className="h-7 rounded-lg bg-foreground/10" />
                    <div className="flex flex-col gap-2">
                      <div className="h-6 rounded-md bg-foreground/10" />
                      <div className="h-6 rounded-md bg-foreground/5" />
                      <div className="h-6 rounded-md bg-foreground/5" />
                    </div>
                    <div className="mt-auto flex items-center gap-2 text-xs text-muted-foreground">
                      <img src="/notistan-logo.png" alt="" className="size-4 object-contain" />
                      v{APP_VERSION}
                    </div>
                  </div>
                  <div className="flex min-w-0 flex-col p-3 sm:p-7">
                    <div className="mb-7 flex items-start justify-between gap-2 sm:gap-4">
                      <div className="flex flex-col gap-2">
                        <div className="h-7 w-20 rounded-md bg-foreground/15 min-[360px]:w-24 sm:w-44" />
                        <div className="h-3 w-20 rounded bg-foreground/5" />
                      </div>
                      <div className="size-8 rounded-lg border bg-muted/40" />
                    </div>
                    <div className="flex flex-col gap-3">
                      <div className="h-3 w-full rounded bg-foreground/10" />
                      <div className="h-3 w-5/6 rounded bg-foreground/10" />
                      <div className="h-3 w-2/3 rounded bg-foreground/10" />
                    </div>
                    <div className="mt-8 flex flex-wrap gap-2">
                      <span className="h-6 w-16 rounded-full bg-primary/15" />
                      <span className="h-6 w-20 rounded-full bg-muted" />
                    </div>
                    <div className="mt-auto grid grid-cols-2 gap-3">
                      <div className="h-20 rounded-xl border bg-muted/30" />
                      <div className="h-20 rounded-xl border bg-muted/30" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="ozellikler" className="border-y bg-muted/20">
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-16 sm:px-8 sm:py-24 lg:px-10">
            <div className="flex max-w-2xl flex-col gap-3">
              <Badge variant="secondary">{t('landing.featuresEyebrow')}</Badge>
              <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                {t('landing.featuresTitle')}
              </h2>
              <p className="leading-7 text-muted-foreground">
                {t('landing.featuresDescription')}
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {FEATURES.map(({ titleKey, descriptionKey, icon: Icon }) => (
                <article
                  key={titleKey}
                  className="flex min-h-64 flex-col gap-5 rounded-3xl border bg-card p-6 shadow-sm sm:p-7"
                >
                  <div className="flex size-11 items-center justify-center rounded-2xl border bg-muted/50">
                    <Icon className="size-5" />
                  </div>
                  <div className="mt-auto flex flex-col gap-2">
                    <h3 className="text-lg font-semibold tracking-tight">{t(titleKey)}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">
                      {t(descriptionKey)}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="indir" className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 py-16 sm:px-8 sm:py-24 lg:px-10">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
            <Badge variant="outline">{t('landing.downloadsEyebrow')}</Badge>
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              {t('landing.downloadsTitle')}
            </h2>
            <p className="leading-7 text-muted-foreground">
              {t('landing.downloadsDescription')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {DOWNLOAD_OPTIONS.map(({ id, title, detailKey, extension, icon: Icon }) => {
              const href = downloadLinks[id]
              const isDirectFile = /\.(dmg|exe)$/i.test(href)
              return (
                <a
                  key={title}
                  href={href}
                  download={isDirectFile ? '' : undefined}
                  target={isDirectFile ? undefined : '_blank'}
                  rel={isDirectFile ? undefined : 'noreferrer'}
                  className="group flex min-h-40 items-center gap-4 rounded-3xl border bg-card p-5 shadow-sm outline-none transition-all hover:-translate-y-1 hover:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-6"
                  aria-label={t('landing.downloadAria', {
                    platform: title,
                    extension,
                  })}
                >
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{t(detailKey)}</p>
                    <Badge variant="secondary" className="mt-3">
                      {extension}
                    </Badge>
                  </div>
                  <Download className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-y-0.5" />
                </a>
              )
            })}
          </div>
        </section>
      </main>

      <footer className="px-4 pb-4 sm:px-8 sm:pb-8 lg:px-10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 overflow-hidden rounded-3xl border bg-card p-5 shadow-sm sm:p-8 lg:p-10">
          <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
            <div className="flex max-w-md flex-col items-start gap-4">
              <div className="flex items-center gap-3">
                <img src="/notistan-logo.png" alt="" className="size-10 object-contain" />
                <span className="text-xl font-semibold tracking-tight text-foreground">
                  Notistan
                </span>
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                {t('landing.footerBrandDescription')}
              </p>
            </div>

            <div className="flex min-w-0 flex-col gap-5 rounded-2xl border bg-background/70 p-4 sm:flex-row sm:items-start sm:p-6">
              <div
                aria-hidden="true"
                className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-muted text-xl"
              >
                👨‍💻
              </div>
              <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('landing.developer')}
                </p>
                <p className="text-sm leading-6 text-muted-foreground">
                  {t('landing.footerDeveloperDescription')}
                </p>
                <Button
                  variant="outline"
                  render={
                    <a
                      href="https://hamzabektas.xyz"
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  }
                  className="mt-2 h-auto min-h-11 w-full max-w-full justify-between whitespace-normal rounded-2xl px-4 py-2 text-left sm:w-auto sm:rounded-full"
                >
                  {t('landing.footerContact')}
                  <ExternalLink data-icon="inline-end" />
                </Button>
              </div>
            </div>
          </div>

          <Separator />

          <div className="flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span>{t('landing.footerCopyright')}</span>
            <span>v{APP_VERSION}</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
