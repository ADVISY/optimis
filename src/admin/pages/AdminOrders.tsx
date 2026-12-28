import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/admin/components/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Loader2, Trash2, FileText, ChevronDown, ChevronRight, CheckCircle2, Pause, Play, Ban, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatMoney, toCHF, formatCHF, formatDate, type Currency } from "@/admin/lib/format";
import { yearOptions } from "@/admin/lib/years";
import { InvoiceFormModal } from "@/admin/components/InvoiceFormModal";
import {
  PRODUCT_CATEGORIES,
  DOMAIN_LABELS_FULL,
  OrderDomain,
  buildHierarchyLabel,
  getCategoryLabel,
  getCategoryForDomain,
} from "@/admin/lib/productCategories";
import { Badge } from "@/components/ui/badge";

interface OrderLine {
  id: string;
  product_id: string | null;
  product_name: string;
  category: string;
  subcategory: OrderDomain | "";
  quantity: number;
  unit_price: number;
  currency: Currency;
  fx_rate_to_chf: number;
  comment: string;
}

const newLine = (): OrderLine => ({
  id: crypto.randomUUID(),
  product_id: null,
  product_name: "",
  category: "assurance_finances",
  subcategory: "",
  quantity: 1,
  unit_price: 0,
  currency: "CHF",
  fx_rate_to_chf: 1,
  comment: "",
});

export default function AdminOrders() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [openModal, setOpenModal] = useState(false);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoicePrefill, setInvoicePrefill] = useState<
    | {
        client_id: string;
        order_ids: string[];
        lines: {
          product_id?: string | null;
          product_name?: string | null;
          category?: string | null;
          subcategory?: string | null;
          domain: string;
          quantity: number;
          unit_price: number;
          currency: Currency;
          fx_rate_to_chf: number;
          comment?: string;
        }[];
      }
    | undefined
  >(undefined);

  const [filterClient, setFilterClient] = useState<string>("all");
  const [filterYear, setFilterYear] = useState<string>("all");
  const [filterMonth, setFilterMonth] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<"all" | "billed" | "unbilled">("all");

  // Sélection multi-commandes pour facturation groupée
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [clientId, setClientId] = useState("");
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10));
  const [lines, setLines] = useState<OrderLine[]>([newLine()]);

  const resetForm = () => {
    setEditingOrderId(null);
    setClientId("");
    setOrderDate(new Date().toISOString().slice(0, 10));
    setLines([newLine()]);
  };

  const handleEditOrder = (o: any) => {
    if (o.invoice_id) {
      toast({ title: "Commande déjà facturée", description: "Modification autorisée — pensez à mettre à jour la facture si besoin." });
    }
    setEditingOrderId(o.id);
    setClientId(o.client_id);
    setOrderDate(o.order_date);
    const ls: OrderLine[] = (o.admin_order_lines ?? [])
      .slice()
      .sort((a: any, b: any) => a.position - b.position)
      .map((l: any) => ({
        id: crypto.randomUUID(),
        product_id: l.product_id ?? null,
        product_name: l.product_name ?? "",
        category: l.category ?? getCategoryForDomain(l.subcategory ?? l.domain),
        subcategory: (l.subcategory ?? l.domain ?? "") as OrderDomain | "",
        quantity: Number(l.quantity) || 1,
        unit_price: Number(l.unit_price) || 0,
        currency: (l.currency as Currency) ?? "CHF",
        fx_rate_to_chf: Number(l.fx_rate_to_chf) || 1,
        comment: l.comment ?? "",
      }));
    setLines(ls.length ? ls : [newLine()]);
    setOpenModal(true);
  };

  const { data: clients } = useQuery({
    queryKey: ["admin-orders-clients"],
    queryFn: async () =>
      (await supabase.from("admin_clients").select("id, company_name").order("company_name")).data ?? [],
  });

  const { data: products } = useQuery({
    queryKey: ["admin-orders-products"],
    queryFn: async () =>
      (
        await supabase
          .from("admin_products")
          .select("id, name, domain, unit_price, currency, fx_rate_to_chf, is_active")
          .eq("is_active", true)
          .order("name")
      ).data ?? [],
  });

  const { data: orders, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data } = await supabase
        .from("admin_orders")
        .select("*, admin_clients(id, company_name), admin_order_lines(*)")
        .order("order_date", { ascending: false });
      return data ?? [];
    },
  });

  // Calcule le total CHF d'une commande à partir de ses lignes
  const orderTotalCHF = (o: any) =>
    (o.admin_order_lines ?? []).reduce(
      (s: number, l: any) =>
        s + toCHF(Number(l.line_total ?? l.quantity * l.unit_price), (l.currency as Currency) ?? "CHF", Number(l.fx_rate_to_chf) || 1),
      0
    );

  const filtered = useMemo(() => {
    return (orders ?? []).filter((o: any) => {
      if (filterClient !== "all" && o.client_id !== filterClient) return false;
      if (filterYear !== "all" && !o.order_date.startsWith(filterYear)) return false;
      if (filterMonth !== "all" && !o.order_date.startsWith(filterMonth)) return false;
      if (filterStatus === "billed" && !o.invoice_id) return false;
      if (filterStatus === "unbilled" && o.invoice_id) return false;
      return true;
    });
  }, [orders, filterClient, filterYear, filterMonth, filterStatus]);

  const totalFiltered = filtered.reduce((s: number, o: any) => s + orderTotalCHF(o), 0);

  const months = useMemo(() => {
    const set = new Set<string>();
    (orders ?? []).forEach((o: any) => set.add(o.order_date.slice(0, 7)));
    return Array.from(set)
      .filter((m) => filterYear === "all" || m.startsWith(filterYear))
      .sort()
      .reverse();
  }, [orders, filterYear]);

  const years = useMemo(() => yearOptions((orders ?? []).map((o: any) => o.order_date)), [orders]);

  const handleYearChange = (y: string) => {
    setFilterYear(y);
    // Un mois d'une autre année viderait la liste
    if (y !== "all" && !filterMonth.startsWith(y)) setFilterMonth("all");
  };

  // ─── Sélection ───
  const selectedOrders = useMemo(
    () => (orders ?? []).filter((o: any) => selectedOrderIds.has(o.id)),
    [orders, selectedOrderIds]
  );
  const selectedClientId = selectedOrders[0]?.client_id ?? null;
  const allSameClient = selectedOrders.every((o: any) => o.client_id === selectedClientId);
  const anyAlreadyBilled = selectedOrders.some((o: any) => o.invoice_id);
  const canBillSelection = selectedOrderIds.size > 0 && allSameClient && !anyAlreadyBilled;

  const toggleSelect = (id: string) => {
    setSelectedOrderIds((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };
  const toggleExpand = (id: string) => {
    setExpandedIds((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  const handleInvoiceSelection = () => {
    if (!canBillSelection) return;
    const allLines = selectedOrders.flatMap((o: any) =>
      (o.admin_order_lines ?? []).map((l: any) => ({
        product_id: l.product_id ?? null,
        product_name: l.product_name ?? null,
        category: l.category ?? null,
        subcategory: l.subcategory ?? l.domain ?? null,
        domain: l.domain ?? l.subcategory,
        quantity: Number(l.quantity),
        unit_price: Number(l.unit_price),
        currency: (l.currency as Currency) ?? "CHF",
        fx_rate_to_chf: Number(l.fx_rate_to_chf) || 1,
        comment: l.comment || undefined,
      }))
    );
    setInvoicePrefill({
      client_id: selectedClientId!,
      order_ids: Array.from(selectedOrderIds),
      lines: allLines,
    });
    setInvoiceModalOpen(true);
  };

  const handleInvoiceSingle = (o: any) => {
    if (o.invoice_id) {
      toast({ title: "Déjà facturée", description: "Cette commande est liée à une facture.", variant: "destructive" });
      return;
    }
    const ls = (o.admin_order_lines ?? []).map((l: any) => ({
      product_id: l.product_id ?? null,
      product_name: l.product_name ?? null,
      category: l.category ?? null,
      subcategory: l.subcategory ?? l.domain ?? null,
      domain: l.domain ?? l.subcategory,
      quantity: Number(l.quantity),
      unit_price: Number(l.unit_price),
      currency: (l.currency as Currency) ?? "CHF",
      fx_rate_to_chf: Number(l.fx_rate_to_chf) || 1,
      comment: l.comment || undefined,
    }));
    setInvoicePrefill({ client_id: o.client_id, order_ids: [o.id], lines: ls });
    setInvoiceModalOpen(true);
  };

  const updateLine = (id: string, patch: Partial<OrderLine>) =>
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const removeLine = (id: string) =>
    setLines((ls) => (ls.length === 1 ? ls : ls.filter((l) => l.id !== id)));

  const grandTotalCHF = lines.reduce(
    (s, l) => s + toCHF(l.quantity * l.unit_price, l.currency, l.fx_rate_to_chf),
    0
  );

  const canSubmit =
    !!clientId &&
    lines.length > 0 &&
    lines.every((l) => l.subcategory && l.product_name.trim() && l.quantity > 0 && l.unit_price >= 0);

  const rebuildInvoiceFromOrders = async (invoiceId: string) => {
    // Fetch invoice + current vat_rate
    const { data: inv, error: invErr } = await supabase
      .from("admin_invoices")
      .select("id, vat_rate")
      .eq("id", invoiceId)
      .single();
    if (invErr) throw invErr;

    // Fetch all orders linked to this invoice with their lines
    const { data: linkedOrders, error: loErr } = await supabase
      .from("admin_orders")
      .select("id, admin_order_lines(*)")
      .eq("invoice_id", invoiceId);
    if (loErr) throw loErr;

    const allLines = (linkedOrders ?? []).flatMap((o: any) =>
      (o.admin_order_lines ?? [])
        .slice()
        .sort((a: any, b: any) => a.position - b.position)
        .map((l: any) => ({
          product_id: l.product_id ?? null,
          product_name: l.product_name ?? null,
          category: l.category ?? null,
          subcategory: l.subcategory ?? l.domain ?? null,
          quantity: Number(l.quantity) || 0,
          unit_price: Number(l.unit_price) || 0,
          currency: ((l.currency as Currency) ?? "CHF") as Currency,
          fx_rate_to_chf: Number(l.fx_rate_to_chf) || 1,
          comment: l.comment || "",
        }))
    );

    const invoiceCurrency: Currency = allLines[0]?.currency ?? "CHF";
    const fxToChf = allLines[0]?.fx_rate_to_chf ?? 1;
    const subtotal = allLines.reduce((s, l) => {
      const lt = l.quantity * l.unit_price;
      if (l.currency === invoiceCurrency) return s + lt;
      const chf = toCHF(lt, l.currency, l.fx_rate_to_chf);
      if (invoiceCurrency === "CHF") return s + chf;
      const fxBack = allLines.find((x) => x.currency === invoiceCurrency)?.fx_rate_to_chf || 1;
      return s + chf / fxBack;
    }, 0);
    const vatRate = Number(inv.vat_rate) || 0;
    const vatAmount = +(subtotal * (vatRate / 100)).toFixed(2);
    const total = +(subtotal + vatAmount).toFixed(2);

    // Replace invoice lines
    const { error: dErr } = await (supabase.from("admin_invoice_lines" as any) as any)
      .delete()
      .eq("invoice_id", invoiceId);
    if (dErr) throw dErr;

    const invLineRows = allLines.map((l, i) => {
      const breadcrumb = buildHierarchyLabel({
        category: l.category ?? undefined,
        subcategory: (l.subcategory as OrderDomain) ?? undefined,
        productName: l.product_name ?? undefined,
      });
      return {
        invoice_id: invoiceId,
        position: i,
        description: breadcrumb + (l.comment ? ` — ${l.comment}` : ""),
        quantity: l.quantity,
        unit_price: l.unit_price,
        product_id: l.product_id,
        product_name: l.product_name,
        category: l.category,
        subcategory: l.subcategory,
      };
    });
    if (invLineRows.length > 0) {
      const { error: ilErr } = await (supabase.from("admin_invoice_lines" as any) as any).insert(invLineRows);
      if (ilErr) throw ilErr;
    }

    // Update invoice totals
    const { error: uErr } = await supabase
      .from("admin_invoices")
      .update({
        subtotal,
        vat_amount: vatAmount,
        total,
        currency: invoiceCurrency,
        fx_rate_to_chf: fxToChf,
      })
      .eq("id", invoiceId);
    if (uErr) throw uErr;
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      if (editingOrderId) {
        // Detect linked invoice (if any) before updating
        const { data: existingOrder } = await supabase
          .from("admin_orders")
          .select("invoice_id")
          .eq("id", editingOrderId)
          .single();
        const linkedInvoiceId = existingOrder?.invoice_id ?? null;

        // Update existing order
        const { error: uErr } = await supabase
          .from("admin_orders")
          .update({ client_id: clientId, order_date: orderDate })
          .eq("id", editingOrderId);
        if (uErr) throw uErr;
        // Replace lines: delete then insert
        const { error: dErr } = await (supabase.from("admin_order_lines" as any) as any)
          .delete()
          .eq("order_id", editingOrderId);
        if (dErr) throw dErr;
        const lineRows = lines.map((l, i) => ({
          order_id: editingOrderId,
          position: i,
          product_id: l.product_id,
          product_name: l.product_name,
          category: l.category,
          subcategory: l.subcategory,
          domain: l.subcategory as any,
          quantity: l.quantity,
          // Lignes remplacées (delete + insert) : on réinitialise le solde restant
          // sur la nouvelle quantité, sinon il retomberait au défaut 0 (commande
          // affichée « livrée » et inéligible à la distribution).
          solde_restant: l.quantity,
          unit_price: l.unit_price,
          currency: l.currency,
          fx_rate_to_chf: l.fx_rate_to_chf,
          comment: l.comment || null,
        }));
        const { error: lErr } = await (supabase.from("admin_order_lines" as any) as any).insert(lineRows);
        if (lErr) throw lErr;

        // If the order was linked to an invoice, rebuild it from all linked orders
        if (linkedInvoiceId) {
          await rebuildInvoiceFromOrders(linkedInvoiceId);
        }

        return { id: editingOrderId, order_number: "", invoice_id: linkedInvoiceId } as any;
      }
      const { data: order, error: oErr } = await supabase
        .from("admin_orders")
        .insert({ client_id: clientId, order_date: orderDate })
        .select()
        .single();
      if (oErr) throw oErr;
      const lineRows = lines.map((l, i) => ({
        order_id: order.id,
        position: i,
        product_id: l.product_id,
        product_name: l.product_name,
        category: l.category,
        subcategory: l.subcategory,
        domain: l.subcategory as any, // compat
        quantity: l.quantity,
        // Solde initial = quantité commandée (le défaut SQL est 0 → sinon la
        // commande serait inéligible à la distribution et affichée « livrée »).
        solde_restant: l.quantity,
        unit_price: l.unit_price,
        currency: l.currency,
        fx_rate_to_chf: l.fx_rate_to_chf,
        comment: l.comment || null,
      }));
      const { error: lErr } = await (supabase.from("admin_order_lines" as any) as any).insert(lineRows);
      if (lErr) throw lErr;
      return order;
    },
    onSuccess: (order) => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-invoices"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
      qc.invalidateQueries({ queryKey: ["admin-revenue-by-currency"] });

      const wasEditing = !!editingOrderId;
      setOpenModal(false);
      resetForm();
      toast({
        title: wasEditing ? "Commande mise à jour" : "Commande enregistrée",
        description: wasEditing ? `${lines.length} ligne(s)` : `${(order as any).order_number} · ${lines.length} ligne(s)`,
      });
    },
    onError: (e: any) => toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("admin_orders").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      qc.invalidateQueries({ queryKey: ["admin-revenue-by-currency"] });
      toast({ title: "Commande supprimée" });
    },
    onError: (e: any) => toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  });

  // Pause / Reprendre / Annuler — modifie statut_distribution
  const statutMutation = useMutation({
    mutationFn: async ({ id, statut }: { id: string; statut: "active" | "en_pause" | "annulee" }) => {
      const { error } = await supabase.from("admin_orders").update({ statut_distribution: statut }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] });
      const labels: Record<string, string> = { active: "reprise", en_pause: "mise en pause", annulee: "annulée" };
      toast({ title: `Distribution ${labels[vars.statut]}` });
    },
    onError: (e: any) => toast({ title: "Erreur", description: e.message, variant: "destructive" }),
  });

  return (
    <AdminLayout
      title="Commandes"
      subtitle={`${filtered.length} commande${filtered.length > 1 ? "s" : ""} · ${formatCHF(totalFiltered)}`}
      actions={
        <div className="flex gap-2">
          {selectedOrderIds.size > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleInvoiceSelection}
              disabled={!canBillSelection}
              title={
                !allSameClient
                  ? "Sélectionnez des commandes du même client"
                  : anyAlreadyBilled
                  ? "Une commande sélectionnée est déjà facturée"
                  : "Créer une facture groupée"
              }
            >
              <FileText className="h-4 w-4" />
              Facturer la sélection ({selectedOrderIds.size})
            </Button>
          )}
          <Button onClick={() => setOpenModal(true)} size="sm">
            <Plus className="h-4 w-4" /> Nouvelle commande
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Select value={filterClient} onValueChange={setFilterClient}>
          <SelectTrigger className="bg-white"><SelectValue placeholder="Client" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les clients</SelectItem>
            {clients?.map((c) => <SelectItem key={c.id} value={c.id}>{c.company_name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={(v: any) => setFilterStatus(v)}>
          <SelectTrigger className="bg-white"><SelectValue placeholder="Statut" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes</SelectItem>
            <SelectItem value="unbilled">Non facturées</SelectItem>
            <SelectItem value="billed">Facturées</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterYear} onValueChange={handleYearChange}>
          <SelectTrigger className="bg-white" aria-label="Année"><SelectValue placeholder="Année" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les années</SelectItem>
            {years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterMonth} onValueChange={setFilterMonth}>
          <SelectTrigger className="bg-white"><SelectValue placeholder="Mois" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les mois</SelectItem>
            {months.map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-12 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto" /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="px-3 py-3 w-10"></th>
                    <th className="px-3 py-3 w-10"></th>
                    <th className="px-4 py-3 font-semibold">N° Cmd</th>
                    <th className="px-4 py-3 font-semibold">Date</th>
                    <th className="px-4 py-3 font-semibold">Client</th>
                    <th className="px-4 py-3 font-semibold text-right">Lignes</th>
                    <th className="px-4 py-3 font-semibold text-right">Total (CHF)</th>
                    <th className="px-4 py-3 font-semibold">Statut</th>
                    <th className="px-4 py-3 font-semibold w-48">Distribution</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o: any) => {
                    const isExpanded = expandedIds.has(o.id);
                    const isSelected = selectedOrderIds.has(o.id);
                    const totalChf = orderTotalCHF(o);
                    const lns = o.admin_order_lines ?? [];
                    return (
                      <>
                        <tr
                          key={o.id}
                          className={`border-t border-border hover:bg-muted/30 ${isSelected ? "bg-[hsl(var(--optimis-green))]/5" : ""}`}
                        >
                          <td className="px-3 py-4">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => toggleSelect(o.id)}
                              disabled={!!o.invoice_id}
                            />
                          </td>
                          <td className="px-3 py-4">
                            <button onClick={() => toggleExpand(o.id)} className="text-muted-foreground hover:text-foreground">
                              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                            </button>
                          </td>
                          <td className="px-4 py-4 font-mono text-xs">{o.order_number}</td>
                          <td className="px-4 py-4 text-muted-foreground">{formatDate(o.order_date)}</td>
                          <td className="px-4 py-4 font-medium">{o.admin_clients?.company_name}</td>
                          <td className="px-4 py-4 text-right">{lns.length}</td>
                          <td className="px-4 py-4 text-right font-semibold">{formatCHF(totalChf)}</td>
                          <td className="px-4 py-4">
                            {o.invoice_id ? (
                              <Badge variant="default" className="gap-1"><CheckCircle2 className="h-3 w-3" />Facturée</Badge>
                            ) : (
                              <Badge variant="outline">À facturer</Badge>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <DistributionProgress order={o} />
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {/* Boutons Pause / Reprendre / Annuler (selon statut_distribution) */}
                              {o.statut_distribution === "active" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    if (confirm(`Mettre en pause la distribution de la commande ${o.order_number} ?\nAucun lead ne sera distribué à ce client tant qu'elle reste en pause.`)) {
                                      statutMutation.mutate({ id: o.id, statut: "en_pause" });
                                    }
                                  }}
                                  disabled={statutMutation.isPending}
                                  title="Pause"
                                  className="text-yellow-700 hover:text-yellow-800 hover:bg-yellow-50"
                                >
                                  <Pause className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {o.statut_distribution === "en_pause" && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => statutMutation.mutate({ id: o.id, statut: "active" })}
                                  disabled={statutMutation.isPending}
                                  title="Reprendre"
                                  className="text-green-700 hover:text-green-800 hover:bg-green-50"
                                >
                                  <Play className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {(o.statut_distribution === "active" || o.statut_distribution === "en_pause") && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    if (confirm(`Annuler la distribution de la commande ${o.order_number} ?\nCette action est définitive.`)) {
                                      statutMutation.mutate({ id: o.id, statut: "annulee" });
                                    }
                                  }}
                                  disabled={statutMutation.isPending}
                                  title="Annuler"
                                  className="text-orange-700 hover:text-orange-800 hover:bg-orange-50"
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleInvoiceSingle(o)}
                                disabled={!!o.invoice_id}
                                title="Créer une facture pour cette commande"
                              >
                                <FileText className="h-3.5 w-3.5" />
                                Facturer
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleEditOrder(o)}
                                title="Modifier la commande"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  if (confirm(`Supprimer la commande ${o.order_number} ?`)) deleteMutation.mutate(o.id);
                                }}
                                disabled={deleteMutation.isPending}
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-muted/20">
                            <td colSpan={10} className="px-12 py-3">
                              <table className="w-full text-xs">
                                <thead className="text-muted-foreground">
                                  <tr>
                                    <th className="text-left py-1">Catégorie</th>
                                    <th className="text-left py-1">Sous-catégorie</th>
                                    <th className="text-left py-1">Produit</th>
                                    <th className="text-right py-1">Qté</th>
                                    <th className="text-right py-1">Prix unit.</th>
                                    <th className="text-right py-1">Total ligne</th>
                                    <th className="text-left py-1 pl-4">Commentaire</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {lns.sort((a: any, b: any) => a.position - b.position).map((l: any) => {
                                    const cur: Currency = (l.currency as Currency) ?? "CHF";
                                    const fx = Number(l.fx_rate_to_chf) || 1;
                                    const lt = Number(l.line_total ?? l.quantity * l.unit_price);
                                    const subKey = l.subcategory ?? l.domain;
                                    const catKey = l.category ?? getCategoryForDomain(subKey);
                                    return (
                                      <tr key={l.id}>
                                        <td className="py-1 text-muted-foreground">{getCategoryLabel(catKey)}</td>
                                        <td className="py-1">{DOMAIN_LABELS_FULL[subKey] ?? subKey}</td>
                                        <td className="py-1 font-medium">{l.product_name ?? "—"}</td>
                                        <td className="py-1 text-right">{l.quantity}</td>
                                        <td className="py-1 text-right">{formatMoney(Number(l.unit_price), cur)}</td>
                                        <td className="py-1 text-right font-medium">
                                          {formatMoney(lt, cur)}
                                          {cur === "CAD" && (
                                            <span className="text-muted-foreground ml-1">
                                              (≈ {formatCHF(toCHF(lt, cur, fx))})
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-1 pl-4 text-muted-foreground">{l.comment}</td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr><td colSpan={9} className="px-6 py-12 text-center text-muted-foreground">Aucune commande</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal nouvelle commande */}
      <Dialog open={openModal} onOpenChange={(o) => { setOpenModal(o); if (!o) resetForm(); }}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-[hsl(var(--optimis-green))]">{editingOrderId ? "Modifier la commande" : "Nouvelle commande"}</DialogTitle>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 border-b border-border">
            <div className="space-y-2">
              <Label>Client *</Label>
              <Select value={clientId} onValueChange={setClientId}>
                <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
                <SelectContent>
                  {clients?.map((c) => <SelectItem key={c.id} value={c.id}>{c.company_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Date *</Label>
              <Input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} />
            </div>
          </div>

          <div className="space-y-3 py-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold text-[hsl(var(--optimis-green))]">
                Lignes de commande
              </Label>
              <Button type="button" variant="outline" size="sm" onClick={() => setLines((ls) => [...ls, newLine()])}>
                <Plus className="h-4 w-4" /> Ajouter une ligne
              </Button>
            </div>

            {lines.map((line, idx) => {
              const lineTotal = line.quantity * line.unit_price;
              const lineCHF = toCHF(lineTotal, line.currency, line.fx_rate_to_chf);
              const breadcrumb = buildHierarchyLabel({
                category: line.category,
                subcategory: line.subcategory || null,
                productName: line.product_name || null,
              });
              return (
                <div key={line.id} className="rounded-xl border border-border bg-muted/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-muted-foreground uppercase">Ligne {idx + 1}</span>
                      {breadcrumb && (
                        <span className="text-xs text-[hsl(var(--optimis-green))] font-medium mt-0.5">{breadcrumb}</span>
                      )}
                    </div>
                    {lines.length > 1 && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => removeLine(line.id)}
                        className="h-8 w-8 p-0 text-destructive hover:text-destructive hover:bg-destructive/10">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Produit *</Label>
                    <Select
                      value={line.product_id ?? ""}
                      onValueChange={(productId) => {
                        const p = (products ?? []).find((x: any) => x.id === productId);
                        if (!p) return;
                        updateLine(line.id, {
                          product_id: p.id,
                          product_name: p.name,
                          subcategory: p.domain as OrderDomain,
                          category: getCategoryForDomain(p.domain),
                          unit_price: Number(p.unit_price) || 0,
                          currency: ((p.currency as Currency) ?? "CHF"),
                          fx_rate_to_chf: Number(p.fx_rate_to_chf) || 1,
                        });
                      }}
                    >
                      <SelectTrigger className="bg-white">
                        <SelectValue placeholder="Choisir un produit du catalogue..." />
                      </SelectTrigger>
                      <SelectContent>
                        {PRODUCT_CATEGORIES.map((cat) => {
                          const items = (products ?? []).filter((p: any) =>
                            cat.subDomains.some((s) => s.value === p.domain)
                          );
                          if (items.length === 0) return null;
                          return (
                            <div key={cat.key}>
                              <div className="px-2 py-1 text-[10px] font-bold uppercase text-muted-foreground bg-muted/50">
                                {cat.label}
                              </div>
                              {items.map((p: any) => (
                                <SelectItem key={p.id} value={p.id}>
                                  <span className="text-muted-foreground text-xs">
                                    {DOMAIN_LABELS_FULL[p.domain]} ›{" "}
                                  </span>
                                  <span className="font-medium">{p.name}</span>
                                </SelectItem>
                              ))}
                            </div>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    <p className="text-[11px] text-muted-foreground">
                      Catégorie et sous-catégorie sont déduites automatiquement du produit.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Devise</Label>
                      <Select
                        value={line.currency}
                        onValueChange={(v) => updateLine(line.id, { currency: v as Currency, fx_rate_to_chf: v === "CHF" ? 1 : line.fx_rate_to_chf })}
                      >
                        <SelectTrigger className="bg-white"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="CHF">🇨🇭 CHF</SelectItem>
                          <SelectItem value="CAD">🇨🇦 CAD</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Quantité</Label>
                      <Input type="number" min={1} value={line.quantity}
                        onChange={(e) => updateLine(line.id, { quantity: parseInt(e.target.value) || 0 })} className="bg-white" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Prix unit.</Label>
                      <Input type="number" step="0.01" min={0} value={line.unit_price}
                        onChange={(e) => updateLine(line.id, { unit_price: parseFloat(e.target.value) || 0 })} className="bg-white" />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Total {line.currency}</Label>
                      <div className="h-10 px-3 flex items-center justify-end rounded-md border border-border bg-white font-semibold text-[hsl(var(--optimis-green))]">
                        {formatMoney(lineTotal, line.currency)}
                      </div>
                    </div>
                  </div>

                  {line.currency === "CAD" && (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Taux CAD → CHF (figé)</Label>
                        <Input type="number" step="0.0001" min={0} value={line.fx_rate_to_chf}
                          onChange={(e) => updateLine(line.id, { fx_rate_to_chf: parseFloat(e.target.value) || 0 })} className="bg-white" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">≈ Total CHF</Label>
                        <div className="h-10 px-3 flex items-center justify-end rounded-md border border-border bg-muted/40 text-muted-foreground">
                          {formatCHF(lineCHF)}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label className="text-xs">Commentaire</Label>
                    <Textarea rows={1} value={line.comment}
                      onChange={(e) => updateLine(line.id, { comment: e.target.value })}
                      className="bg-white resize-none" placeholder="Optionnel" />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-[hsl(var(--optimis-green))]/5 border border-[hsl(var(--optimis-green))]/20 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase text-muted-foreground font-semibold">Total commande (équiv. CHF)</p>
              <p className="text-xs text-muted-foreground">{lines.length} ligne{lines.length > 1 ? "s" : ""}</p>
            </div>
            <p className="text-3xl font-bold text-[hsl(var(--optimis-green))]">{formatCHF(grandTotalCHF)}</p>
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => { setOpenModal(false); resetForm(); }}>Annuler</Button>
            <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !canSubmit}>
              {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : editingOrderId ? "Mettre à jour la commande" : "Enregistrer la commande"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <InvoiceFormModal
        open={invoiceModalOpen}
        onOpenChange={(o) => {
          setInvoiceModalOpen(o);
          if (!o) {
            setInvoicePrefill(undefined);
            setSelectedOrderIds(new Set());
          }
        }}
        prefillFromOrder={invoicePrefill}
      />
    </AdminLayout>
  );
}

// ============================================================================
// Composant : barre de progression de distribution pour une commande
// ============================================================================
const STATUT_DIST_LABELS: Record<string, { label: string; color: string; barColor: string }> = {
  attente_paiement: { label: "En attente paiement", color: "text-slate-500", barColor: "bg-slate-300" },
  active: { label: "Distribution en cours", color: "text-blue-700", barColor: "bg-blue-500" },
  epuisee: { label: "Livrée ✓", color: "text-green-700", barColor: "bg-green-500" },
  expiree: { label: "Expirée", color: "text-orange-600", barColor: "bg-orange-400" },
  en_pause: { label: "En pause", color: "text-yellow-700", barColor: "bg-yellow-400" },
  annulee: { label: "Annulée", color: "text-red-600", barColor: "bg-red-400" },
};

function DistributionProgress({ order }: { order: any }) {
  const lines = order.admin_order_lines ?? [];
  const totalQty = lines.reduce((s: number, l: any) => s + (Number(l.quantity) || 0), 0);
  const totalRemaining = lines.reduce((s: number, l: any) => s + (Number(l.solde_restant ?? l.quantity) || 0), 0);
  const distribues = Math.max(0, totalQty - totalRemaining);
  const pct = totalQty > 0 ? Math.min(100, (distribues / totalQty) * 100) : 0;

  const statut = order.statut_distribution ?? "attente_paiement";
  const cfg = STATUT_DIST_LABELS[statut] ?? STATUT_DIST_LABELS.attente_paiement;

  return (
    <div className="space-y-1 min-w-[140px]" title={`${distribues} sur ${totalQty} leads distribués · ${cfg.label}`}>
      <div className="flex items-baseline justify-between text-xs">
        <span className={`font-semibold ${cfg.color}`}>
          {distribues}/{totalQty}
        </span>
        <span className="text-[10px] text-muted-foreground">{Math.round(pct)}%</span>
      </div>
      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
        <div className={`h-full transition-all ${cfg.barColor}`} style={{ width: `${pct}%` }} />
      </div>
      <div className={`text-[10px] ${cfg.color}`}>{cfg.label}</div>
    </div>
  );
}
