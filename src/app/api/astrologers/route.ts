import { NextResponse } from "next/server";
import { getAdsEnabled } from "@/lib/ad-settings";
import { mergeAstrologerDisplayConfig } from "@/lib/astrologers";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "You must be logged in to view astrologers." }, { status: 401 });
  }

  const [user, providers, adsEnabled] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.userId }, select: { isPro: true } }),
    prisma.providerConfig.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "asc" },
      select: { name: true, displayName: true, description: true, isProProvider: true },
    }),
    getAdsEnabled(),
  ]);

  if (!user) {
    return NextResponse.json({ error: "User was not found." }, { status: 404 });
  }

  return NextResponse.json({
    astrologers: providers.map((provider) => {
      const { providerName, name, tagline, symbol, isProProvider, isLocked } =
        mergeAstrologerDisplayConfig(provider, provider.isProProvider && !user.isPro);
      return { providerName, name, tagline, symbol, isProProvider, isLocked };
    }),
    adsEnabled,
  }, { headers: { "Cache-Control": "private, no-store" } });
}
