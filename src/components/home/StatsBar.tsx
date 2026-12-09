import { Users, ThumbsUp, BadgeCheck } from "lucide-react";
import { useTranslation } from "react-i18next";

const StatsBar = () => {
  const { t } = useTranslation();

  const stats = [
    { icon: Users, value: "+10'000", labelKey: "stats.usersLabel", sublabelKey: "stats.usersSublabel" },
    { icon: ThumbsUp, value: "95%", labelKey: "stats.recommendLabel", sublabelKey: "stats.recommendSublabel" },
    { icon: BadgeCheck, value: "100%", labelKey: "stats.freeLabel", sublabelKey: "stats.freeSublabel" },
  ];

  return (
    <section className="bg-background">
      <div className="container py-12 md:py-14">
        <div className="grid gap-5 sm:grid-cols-3">
          {stats.map((stat, i) => (
            <div key={i} className="flex items-center gap-4 rounded-3xl border border-border bg-card p-6 shadow-soft">
              <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-optimis-mint">
                <stat.icon className="h-7 w-7 text-optimis-green" />
              </span>
              <div>
                <p className="font-heading text-2xl font-extrabold text-foreground">
                  {stat.value} <span className="text-optimis-green">{t(stat.labelKey)}</span>
                </p>
                <p className="text-muted-foreground">{t(stat.sublabelKey)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsBar;
