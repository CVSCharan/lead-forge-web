import { BrandLogo } from "@/components/BrandLogo";

export default function Loading() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-background text-foreground">
      <BrandLogo size="lg" showSubtitle />
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="size-2 rounded-full bg-primary animate-pulse" />
        Loading workspace...
      </div>
    </main>
  );
}
