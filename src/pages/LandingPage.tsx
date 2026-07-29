import {
  Apple,
  ArrowRight,
  Check,
  Download,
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
import { APP_VERSION } from '@/lib/version'

const DOWNLOAD_OPTIONS = [
  {
    title: 'macOS',
    detail: 'Apple Silicon ve Intel',
    extension: '.dmg',
    icon: Apple,
  },
  {
    title: 'Windows',
    detail: 'Windows 10 ve üzeri',
    extension: '.exe',
    icon: MonitorDown,
  },
  {
    title: 'Android',
    detail: 'Android 8 ve üzeri',
    extension: '.apk',
    icon: Smartphone,
  },
] as const

const FEATURES = [
  {
    title: 'Konuş, Notistan yazsın',
    description:
      'Aklından geçenleri sesli nota dönüştür. Düşünce akışını bozmadan yakala ve düzenle.',
    icon: Mic2,
  },
  {
    title: 'Çalışma alanın, senin stilin',
    description:
      'Aydınlık, karanlık ve karakterli temalarla odağını destekleyen görünümü seç.',
    icon: Palette,
  },
  {
    title: 'Bağlantı beklemez',
    description:
      'PWA ve çevrimdışı çalışma desteğiyle notların internet olmasa da yanında kalır.',
    icon: WifiOff,
  },
] as const

export function LandingPage() {
  return (
    <div className="min-h-svh overflow-x-hidden bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label="Notistan ana sayfa"
        >
          <img src="/favicon.svg" alt="" className="size-8" />
          <span className="text-lg font-semibold tracking-tight">Notistan</span>
        </Link>

        <Button
          size="lg"
          render={<Link to="/app" />}
          className="h-10 rounded-full px-4 sm:px-5"
        >
          Web&apos;de Aç
          <ArrowRight data-icon="inline-end" />
        </Button>
      </header>

      <main>
        <section className="relative mx-auto grid min-h-[calc(100svh-5rem)] w-full max-w-7xl items-center gap-14 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:py-24">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 size-[32rem] -translate-x-1/2 rounded-full bg-primary/5 blur-3xl"
          />

          <div className="relative flex max-w-3xl flex-col items-start gap-7">
            <Badge variant="outline" className="h-7 gap-2 px-3">
              <MoonStar data-icon="inline-start" />
              Düşünceleriniz için sakin bir alan
            </Badge>

            <div className="flex flex-col gap-5">
              <h1 className="max-w-4xl text-4xl leading-[1.05] font-semibold tracking-[-0.045em] text-balance sm:text-6xl lg:text-7xl">
                Aklındaki her şeyi, tek bir yerde düzenle.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-pretty text-muted-foreground sm:text-lg sm:leading-8">
                Notistan; notlarını, görevlerini ve fikirlerini sade bir çalışma alanında
                birleştirir. Web&apos;de, masaüstünde ve mobilde aynı odakla çalış.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Button
                size="lg"
                render={<Link to="/app" />}
                className="h-11 rounded-full px-6"
              >
                Notistan&apos;ı Aç
                <ArrowRight data-icon="inline-end" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                render={<a href="#indir" />}
                className="h-11 rounded-full px-6"
              >
                Uygulamayı İndir
                <Download data-icon="inline-end" />
              </Button>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Check className="size-4" />
                Ücretsiz başla
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="size-4" />
                Çevrimdışı çalış
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="size-4" />
                Cihazlar arasında eşitle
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
                <div className="grid min-h-96 grid-cols-[7.5rem_1fr] sm:grid-cols-[10rem_1fr]">
                  <div className="flex flex-col gap-4 border-r bg-muted/30 p-3 sm:p-4">
                    <div className="h-7 rounded-lg bg-foreground/10" />
                    <div className="flex flex-col gap-2">
                      <div className="h-6 rounded-md bg-foreground/10" />
                      <div className="h-6 rounded-md bg-foreground/5" />
                      <div className="h-6 rounded-md bg-foreground/5" />
                    </div>
                    <div className="mt-auto flex items-center gap-2 text-xs text-muted-foreground">
                      <img src="/favicon.svg" alt="" className="size-4" />
                      v{APP_VERSION}
                    </div>
                  </div>
                  <div className="flex min-w-0 flex-col p-5 sm:p-7">
                    <div className="mb-7 flex items-start justify-between gap-4">
                      <div className="flex flex-col gap-2">
                        <div className="h-7 w-32 rounded-md bg-foreground/15 sm:w-44" />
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
          <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
            <div className="flex max-w-2xl flex-col gap-3">
              <Badge variant="secondary">Her yerde üretkenlik</Badge>
              <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Düşünceden tamamlanmış işe, daha az sürtünmeyle.
              </h2>
              <p className="leading-7 text-muted-foreground">
                İhtiyacın olan araçlar görünür; geri kalanı odağından çekilir.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {FEATURES.map(({ title, description, icon: Icon }) => (
                <article
                  key={title}
                  className="flex min-h-64 flex-col gap-5 rounded-3xl border bg-card p-6 shadow-sm sm:p-7"
                >
                  <div className="flex size-11 items-center justify-center rounded-2xl border bg-muted/50">
                    <Icon className="size-5" />
                  </div>
                  <div className="mt-auto flex flex-col gap-2">
                    <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
                    <p className="text-sm leading-6 text-muted-foreground">{description}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="indir" className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
            <Badge variant="outline">Masaüstü ve mobil</Badge>
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              Notistan&apos;ı yanına al.
            </h2>
            <p className="leading-7 text-muted-foreground">
              Kullandığın platformu seç. İndirme bağlantıları yakında aktif olacak.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {DOWNLOAD_OPTIONS.map(({ title, detail, extension, icon: Icon }) => (
              <a
                key={title}
                href="#"
                className="group flex min-h-40 items-center gap-4 rounded-3xl border bg-card p-5 shadow-sm outline-none transition-all hover:-translate-y-1 hover:shadow-lg focus-visible:ring-3 focus-visible:ring-ring/50 sm:p-6"
                aria-label={`${title} için Notistan indir (${extension})`}
              >
                <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
                  <Badge variant="secondary" className="mt-3">
                    {extension}
                  </Badge>
                </div>
                <Download className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-y-0.5" />
              </a>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
          <div className="flex items-center gap-2">
            <img src="/favicon.svg" alt="" className="size-5" />
            <span>Notistan · Fikirlerine yer aç.</span>
          </div>
          <span>v{APP_VERSION}</span>
        </div>
      </footer>
    </div>
  )
}
