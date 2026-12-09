import Link from "next/link";
import { Home, SearchX, Users } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BrandLogo size="lg" showSubtitle />
        </div>

        <Card className="border-border/80 shadow-lg text-center">
          <CardHeader className="items-center space-y-3">
            <Badge variant="amber" className="font-mono">
              404 · Not Found
            </Badge>
            <div className="flex size-12 items-center justify-center rounded-2xl border border-border bg-muted/50">
              <SearchX className="size-6 text-muted-foreground" />
            </div>
            <CardTitle className="text-xl" style={{ fontFamily: "var(--font-display)" }}>
              Page or Lead Not Found
            </CardTitle>
            <CardDescription>
              The route or lead record you requested does not exist or may have been removed.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            <Button asChild>
              <Link href="/">
                <Home className="size-4" />
                Home Workspace
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/?tab=leads">
                <Users className="size-4" />
                Browse Leads
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
