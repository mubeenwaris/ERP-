export class UserResolver {
  async getUserName(prisma: any, userId: string): Promise<string | null> {
    if (!userId) return null;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true },
    });

    return user?.name || null;
  }

  async getUserMap(prisma: any, userIds: string[]): Promise<Record<string, string>> {
    const ids = Array.from(new Set(userIds.filter(Boolean)));

    if (!ids.length) return {};

    const users = await prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    });

    const map: Record<string, string> = {};
    for (const u of users) map[u.id] = u.name;

    return map;
  }
}
