import { describe, it, expect, vi, beforeAll } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";

const db = vi.hoisted(() => {
  const order = (id: string, order_date: string, unit_price: number) => ({
    id, order_date, order_number: id, client_id: "c1", invoice_id: null,
    admin_clients: { id: "c1", company_name: "Courtier Test" },
    admin_order_lines: [{ id: `l-${id}`, position: 0, quantity: 10, unit_price, currency: "CHF", fx_rate_to_chf: 1 }],
  });
  const orders = [order("CMD-2027", "2027-01-01", 70), order("CMD-2026-12", "2026-12-31", 50), order("CMD-2026-01", "2026-01-15", 30)];
  return {
    admin_orders: orders,
    admin_order_lines: orders.map((o) => ({
      ...o.admin_order_lines[0],
      admin_orders: { order_date: o.order_date },
      admin_products: { avg_cpl: 10, currency: "CHF", fx_rate_to_chf: 1 },
    })),
  } as Record<string, any[]>;
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      const q: any = { then: (ok: any) => Promise.resolve({ data: db[table] ?? [], count: 0, error: null }).then(ok) };
      ["select", "order", "eq", "lt", "limit"].forEach((m) => (q[m] = () => q));
      return q;
    },
  },
}));
vi.mock("@/admin/components/AdminLayout", () => ({
  AdminLayout: ({ subtitle, children }: { subtitle: string; children: ReactNode }) => (
    <div><p data-testid="subtitle">{subtitle}</p>{children}</div>
  ),
}));
vi.mock("@/admin/components/RevenueCostChart", () => ({
  RevenueCostChart: ({ data }: any) => <pre data-testid="chart">{data.map((d: any) => d.revenue).join(",")}</pre>,
}));

import AdminOrders from "./AdminOrders";
import AdminDashboard from "./AdminDashboard";

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.hasPointerCapture = vi.fn(() => false);
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} } as any;
});

const show = (ui: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>
  );

const pick = async (trigger: HTMLElement, option: string) => {
  fireEvent.keyDown(trigger, { key: "Enter" });
  fireEvent.keyDown(await screen.findByRole("option", { name: option }), { key: "Enter" });
};
const digits = (el: HTMLElement) => el.textContent!.replace(/[^\d.]/g, "");

describe("filtre par année", () => {
  it("commandes : sépare 2026 et 2027 et remet le mois à zéro", async () => {
    show(<AdminOrders />);
    await screen.findByText("CMD-2027");
    const year = screen.getByRole("combobox", { name: "Année" });
    const month = screen.getAllByRole("combobox").at(-1)!;

    await pick(year, "2026");
    expect(screen.queryByText("CMD-2027")).toBeNull();
    expect(screen.getByText("CMD-2026-12")).toBeInTheDocument();
    expect(screen.getByTestId("subtitle")).toHaveTextContent(/2 commandes.*800/);

    await pick(month, "2026-12");
    expect(screen.queryByText("CMD-2026-01")).toBeNull();

    await pick(year, "2027");
    expect(month).toHaveTextContent("Tous les mois");
    expect(screen.getByText("CMD-2027")).toBeInTheDocument();
    expect(screen.queryByText("CMD-2026-12")).toBeNull();
  });

  it("dashboard : n'additionne plus janvier 2026 et janvier 2027", async () => {
    show(<AdminDashboard />);
    const revenue = () => digits(within(screen.getByText("Chiffre d'affaires").parentElement!).getAllByText(/CHF/).at(-1)!);
    await screen.findAllByText("Courtier Test");
    const year = screen.getByRole("combobox", { name: "Année" });

    await pick(year, "2026");
    expect(revenue()).toBe("800.00");
    expect(screen.getByTestId("chart").textContent).toBe("300,0,0,0,0,0,0,0,0,0,0,500");

    await pick(year, "2027");
    expect(revenue()).toBe("700.00");
    expect(screen.getByTestId("chart").textContent).toBe("700,0,0,0,0,0,0,0,0,0,0,0");

    await pick(year, "Toutes les années");
    expect(revenue()).toBe("1500.00");
  });
});
