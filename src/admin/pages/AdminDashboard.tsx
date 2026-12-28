import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/admin/components/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Users, ShoppingBag, FileText, Clock, TrendingUp, TrendingDown, Percent, AlertTriangle, Inbox } from "lucide-react";
import { RevenueCostChart, RevenueCostPoint } from "@/admin/components/RevenueCostChart";
import { formatCHF, formatCAD, formatMoney, toCHF, type Currency, formatDate, STATUS_LABELS } from "@/admin/lib/format";
import { monthIndexOf, yearOf, yearOptions } from "@/admin/lib/years";
import { DOMAIN_LABELS_FULL } from "@/admin/lib/productCategories";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

const MONTH_LABELS = [
  "Janvier", "Février", "Mars", "Avril", "Mai", "Juin",
  "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre",
];
const MONTH_SHORT = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];

interface FinancialRow {
  date: string | null;
  currency: Currency;
  native: number;
  revenue: number;
  cost: number;
}

export default function AdminDashboard() {
  const [year, setYear] = useState<"all" | number>(new Date().getFullYear());
  // "all" = année / 0..11 = mois
  const [period, setPeriod] = useState<"all" | number>("all");

  const { data: activeClientsCount } = useQuery({
    queryKey: ["admin-active-clients-count"],
    queryFn: async () => {
      const { count } = await supabase
        .from("admin_clients")
        .select("id", { count: "exact", head: true })
        .eq("status", "actif");
      return count ?? 0;
    },
  });

  // Leads : en attente de distribution (statut 'nouveau'), urgents (>24h), livrés (distribués)
  const { data: leadsStats } = useQuery({
    queryKey: ["admin-leads-stats"],
    refetchInterval: 60_000,
    queryFn: async () => {
      const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const [nouveau, urgent, distribue] = await Promise.all([
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("statut", "nouveau"),
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("statut", "nouveau").lt("cree_le", since24h),
        supabase.from("leads").select("id", { count: "exact", head: true }).eq("statut", "distribue"),
      ]);
      return {
        nouveau: nouveau.count ?? 0,
        urgent: urgent.count ?? 0,
        distribue: distribue.count ?? 0,
      };
    },
  });

  // CA + coût par ligne de commande (joint sur admin_products pour récupérer avg_cpl)
  const { data: financialRows } = useQuery({
    queryKey: ["admin-financials"],
    queryFn: async () => {
      const { data } = await (supabase.from("admin_order_lines" as any) as any)
        .select("quantity, unit_price, currency, fx_rate_to_chf, product_id, admin_orders(order_date), admin_products(avg_cpl, currency, fx_rate_to_chf)");
      return (data ?? []).map((l: any): FinancialRow => {
        const currency: Currency = (l.currency as Currency) ?? "CHF";
        const qty = Number(l.quantity) || 0;
        const native = qty * (Number(l.unit_price) || 0);
        // Coût = avg_cpl du produit × quantité (converti en CHF)
        const prod = l.admin_products;
        const cplCur: Currency = (prod?.currency as Currency) ?? "CHF";
        return {
          date: l.admin_orders?.order_date ?? null,
          currency,
          native,
          revenue: toCHF(native, currency, Number(l.fx_rate_to_chf) || 1),
          cost: toCHF(qty * (Number(prod?.avg_cpl) || 0), cplCur, Number(prod?.fx_rate_to_chf) || 1),
        };
      }) as FinancialRow[];
    },
  });

  // Factures : émises (non-brouillon) + en attente (envoyée / en_attente), par période.
  // Clé sous "admin-stats" pour profiter des invalidations existantes (création/màj/suppression facture).
  const { data: invoiceRows } = useQuery({
    queryKey: ["admin-stats", "invoices"],
    queryFn: async () => {
      const { data } = await supabase
        .from("admin_invoices")
        .select("status, invoice_date");
      return data ?? [];
    },
  });

  const invoiceStats = useMemo(() => {
    const rows = (invoiceRows ?? []).filter((r: any) => {
      if (year !== "all" && yearOf(r.invoice_date) !== year) return false;
      return period === "all" || monthIndexOf(r.invoice_date) === period;
    });
    return {
      issued: rows.filter((r: any) => r.status && r.status !== "brouillon").length,
      pending: rows.filter((r: any) => r.status === "envoyee" || r.status === "en_attente").length,
    };
  }, [invoiceRows, year, period]);

  const { data: recentClients } = useQuery({
    queryKey: ["admin-recent-clients"],
    queryFn: async () => {
      const { data } = await supabase
        .from("admin_clients")
        .select("id, company_name, contact_name, status, created_at")
        .order("created_at", { ascending: false })
        .limit(5);
      return data ?? [];
    },
  });

  const { data: recentInvoices } = useQuery({
    queryKey: ["admin-recent-invoices"],
    queryFn: async () => {
      const { data } = await supabase
        .from("admin_invoices")
        .select("id, invoice_number, total, status, invoice_date, currency, fx_rate_to_chf, admin_clients(company_name)")
        .order("invoice_date", { ascending: false })
        .limit(5);
      return data ?? [];
    },
  });

  const { data: recentOrders } = useQuery({
    queryKey: ["admin-recent-orders"],
    queryFn: async () => {
      const { data } = await (supabase
        .from("admin_orders") as any)
        .select("id, order_date, order_number, admin_clients(company_name), admin_order_lines(quantity, unit_price, currency, fx_rate_to_chf, domain)")
        .order("order_date", { ascending: false })
        .limit(5);
      return (data ?? []) as any[];
    },
  });

  const years = useMemo(
    () => yearOptions([
      ...(financialRows ?? []).map((r) => r.date),
      ...(invoiceRows ?? []).map((r: any) => r.invoice_date),
    ]),
    [financialRows, invoiceRows]
  );

  // Agrégation selon l'année et le mois choisis ; le graphique montre toujours les 12 mois de l'année
  const { periodFinancials, monthlyAgg } = useMemo(() => {
    const monthlyAgg = Array.from({ length: 12 }, () => ({ revenue: 0, cost: 0 }));
    const periodFinancials = { revenue: 0, cost: 0, native: { CHF: 0, CAD: 0 } as Record<Currency, number> };
    (financialRows ?? []).forEach((r) => {
      if (year !== "all" && yearOf(r.date) !== year) return;
      const m = monthIndexOf(r.date);
      if (m !== null) {
        monthlyAgg[m].revenue += r.revenue;
        monthlyAgg[m].cost += r.cost;
      }
      if (period !== "all" && m !== period) return;
      periodFinancials.revenue += r.revenue;
      periodFinancials.cost += r.cost;
      periodFinancials.native[r.currency] += r.native;
    });
    return { periodFinancials, monthlyAgg };
  }, [financialRows, year, period]);

  const totalRevenue = periodFinancials.revenue;
  const totalCost = periodFinancials.cost;
  const totalMargin = totalRevenue - totalCost;
  const marginPct = totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0;

  const cadNative = periodFinancials.native.CAD;
  const chfNative = periodFinancials.native.CHF;

  const chartData: RevenueCostPoint[] = useMemo(
    () =>
      monthlyAgg.map((m, i) => ({
        name: MONTH_SHORT[i],
        revenue: Math.round(m.revenue),
        cost: Math.round(m.cost),
        margin: Math.round(m.revenue - m.cost),
      })),
    [monthlyAgg]
  );

  const secondaryCards = [
    { label: "Clients actifs", value: activeClientsCount ?? "—", icon: Users, color: "from-emerald-500/10 to-emerald-500/5" },
    { label: "Leads livrés", value: leadsStats?.distribue ?? "—", icon: ShoppingBag, color: "from-blue-500/10 to-blue-500/5" },
    { label: "Factures émises", value: invoiceStats.issued, icon: FileText, color: "from-violet-500/10 to-violet-500/5" },
    { label: "Factures en attente", value: invoiceStats.pending, icon: Clock, color: "from-orange-500/10 to-orange-500/5" },
  ];

  const statusVariant = (status: string) => {
    if (status === "payee" || status === "actif") return "default";
    if (status === "en_attente" || status === "envoyee") return "secondary";
    return "outline";
  };

  const yearLabel = year === "all" ? "Toutes les années" : String(year);
  const periodLabel =
    period === "all" ? yearLabel : `${MONTH_LABELS[period]} ${year === "all" ? "(toutes les années)" : year}`;

  return (
    <AdminLayout title="Dashboard" subtitle={`Vue d'ensemble · ${periodLabel}`}>
      {/* Alerte leads en attente de distribution */}
      {leadsStats && leadsStats.nouveau > 0 && (
        <Link to="/admin/leads" className="block mb-6">
          <div
            className={`flex items-center gap-4 rounded-xl border p-4 transition hover:shadow-md ${
              leadsStats.urgent > 0
                ? "bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200"
                : "bg-gradient-to-r from-emerald-50 to-emerald-50/40 border-emerald-200"
            }`}
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                leadsStats.urgent > 0 ? "bg-amber-100" : "bg-emerald-100"
              }`}
            >
              {leadsStats.urgent > 0 ? (
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              ) : (
                <Inbox className="h-5 w-5 text-[hsl(var(--optimis-green))]" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm text-[hsl(var(--optimis-green-dark))]">
                {leadsStats.nouveau} lead{leadsStats.nouveau > 1 ? "s" : ""} en attente de distribution
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {leadsStats.urgent > 0
                  ? `Dont ${leadsStats.urgent} en attente depuis plus de 24 h — à traiter en priorité.`
                  : "À valider puis distribuer aux courtiers."}
              </p>
            </div>
            <span className="text-sm font-semibold text-[hsl(var(--optimis-green))] whitespace-nowrap">
              Traiter →
            </span>
          </div>
        </Link>
      )}

      {/* Sélecteur de période */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-6">
        <span className="text-sm font-medium text-muted-foreground">Période :</span>
        <Select
          value={String(year)}
          onValueChange={(v) => setYear(v === "all" ? "all" : Number(v))}
        >
          <SelectTrigger className="w-full sm:w-48 bg-white" aria-label="Année">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les années</SelectItem>
            {years.map((y) => (
              <SelectItem key={y} value={String(y)}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={period === "all" ? "all" : String(period)}
          onValueChange={(v) => setPeriod(v === "all" ? "all" : Number(v))}
        >
          <SelectTrigger className="w-full sm:w-56 bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les mois</SelectItem>
            {MONTH_LABELS.map((m, i) => (
              <SelectItem key={m} value={String(i)}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* KPI principaux : CA / Coûts / Marge */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Card className="bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 border-0 cursor-help">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <TrendingUp className="h-5 w-5 text-[hsl(var(--optimis-green))]" />
                    {cadNative > 0 && <span className="text-[10px] font-semibold text-muted-foreground">CHF + CAD</span>}
                  </div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Chiffre d'affaires</p>
                  <p className="text-3xl font-bold text-[hsl(var(--optimis-green))] mt-1">{formatCHF(totalRevenue)}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">Prix de vente des leads livrés</p>
                </CardContent>
              </Card>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="space-y-1">
              <p className="font-semibold text-xs">Détail par devise ({periodLabel})</p>
              <p className="text-xs">🇨🇭 CHF natif : <strong>{formatCHF(chfNative)}</strong></p>
              <p className="text-xs">🇨🇦 CAD natif : <strong>{formatCAD(cadNative)}</strong></p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        <Card className="bg-gradient-to-br from-rose-500/15 to-rose-500/5 border-0">
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-3">
              <TrendingDown className="h-5 w-5 text-rose-600" />
            </div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Coût total</p>
            <p className="text-3xl font-bold text-rose-700 mt-1">{formatCHF(totalCost)}</p>
            <p className="text-[11px] text-muted-foreground mt-1">Σ (avg_cpl × quantité)</p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500/15 to-amber-500/5 border-0">
          <CardContent className="p-5">
            <div className="flex items-start justify-between mb-3">
              <Percent className="h-5 w-5 text-amber-600" />
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${marginPct >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                {marginPct.toFixed(1)}%
              </span>
            </div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">Marge nette</p>
            <p className={`text-3xl font-bold mt-1 ${totalMargin >= 0 ? "text-[hsl(var(--optimis-green))]" : "text-rose-700"}`}>
              {formatCHF(totalMargin)}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">CA − Coût</p>
          </CardContent>
        </Card>
      </div>

      {/* Cartes secondaires */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {secondaryCards.map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className={`bg-gradient-to-br ${color} border-0`}>
            <CardContent className="p-5">
              <div className="flex items-start justify-between mb-3">
                <Icon className="h-5 w-5 text-[hsl(var(--optimis-green))]" />
              </div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">{label}</p>
              <p className="text-2xl font-bold text-[hsl(var(--optimis-green))] mt-1">{value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Graphique combiné CA / Coûts / Marge */}
      <div className="mb-8">
        <RevenueCostChart
          data={chartData}
          subtitle={period === "all" ? `${yearLabel} · par mois (données réelles)` : `Mois sélectionné : ${periodLabel}`}
        />
      </div>

      {/* Listes récentes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[hsl(var(--optimis-green))]">Derniers clients</h3>
              <Link to="/admin/clients" className="text-sm text-[hsl(var(--optimis-green))] hover:underline">Voir tout</Link>
            </div>
            <div className="space-y-3">
              {recentClients?.map((c) => (
                <div key={c.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div>
                    <p className="font-medium text-sm">{c.company_name}</p>
                    <p className="text-xs text-muted-foreground">{c.contact_name}</p>
                  </div>
                  <Badge variant={statusVariant(c.status)}>{STATUS_LABELS[c.status]}</Badge>
                </div>
              ))}
              {recentClients?.length === 0 && <p className="text-sm text-muted-foreground">Aucun client</p>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[hsl(var(--optimis-green))]">Dernières factures</h3>
              <Link to="/admin/factures" className="text-sm text-[hsl(var(--optimis-green))] hover:underline">Voir tout</Link>
            </div>
            <div className="space-y-3">
              {recentInvoices?.map((i: any) => {
                const cur: Currency = (i.currency as Currency) ?? "CHF";
                const fx = Number(i.fx_rate_to_chf) || 1;
                return (
                  <div key={i.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="font-medium text-sm">{i.invoice_number}</p>
                      <p className="text-xs text-muted-foreground">{i.admin_clients?.company_name} · {formatDate(i.invoice_date)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">
                        {formatMoney(Number(i.total), cur)}
                        {cur === "CAD" && (
                          <span className="text-[10px] text-muted-foreground ml-1">
                            (≈ {formatCHF(toCHF(Number(i.total), cur, fx))})
                          </span>
                        )}
                      </p>
                      <Badge variant={statusVariant(i.status)} className="text-xs">{STATUS_LABELS[i.status]}</Badge>
                    </div>
                  </div>
                );
              })}
              {recentInvoices?.length === 0 && <p className="text-sm text-muted-foreground">Aucune facture</p>}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[hsl(var(--optimis-green))]">Dernières commandes</h3>
              <Link to="/admin/commandes" className="text-sm text-[hsl(var(--optimis-green))] hover:underline">Voir tout</Link>
            </div>
            <div className="space-y-3">
              {recentOrders?.map((o: any) => {
                const lns = o.admin_order_lines ?? [];
                const totalChf = lns.reduce(
                  (s: number, l: any) =>
                    s + toCHF((Number(l.quantity) || 0) * (Number(l.unit_price) || 0), (l.currency as Currency) ?? "CHF", Number(l.fx_rate_to_chf) || 1),
                  0
                );
                const totalQty = lns.reduce((s: number, l: any) => s + (Number(l.quantity) || 0), 0);
                const firstDomain = lns[0]?.domain;
                const more = lns.length > 1 ? ` + ${lns.length - 1}` : "";
                return (
                  <div key={o.id} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                    <div>
                      <p className="font-medium text-sm">{o.admin_clients?.company_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {firstDomain ? (DOMAIN_LABELS_FULL[firstDomain] ?? firstDomain) : "—"}{more} · {formatDate(o.order_date)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm">{formatCHF(totalChf)}</p>
                      <p className="text-xs text-muted-foreground">{totalQty} leads · {lns.length} ligne{lns.length > 1 ? "s" : ""}</p>
                    </div>
                  </div>
                );
              })}
              {recentOrders?.length === 0 && <p className="text-sm text-muted-foreground">Aucune commande</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
