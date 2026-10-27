export type AdminOrder = {
  id: string;
  product_id: string;
  buyer_id: string;
  vendor_id: string;
  amount: number;
  commission: number;
  status: string;
  payout_status: string;
  paid_at: string | null;
  created_at: string;
};

export function adminStatistics(orders: AdminOrder[], profiles: { created_at: string }[], now = new Date()) {
  const completed = orders.filter(order => order.status === "completed" && order.paid_at);
  const monthly = Array.from({ length: 6 }, (_, index) => {
    const start = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    const within = (date: string) => new Date(date) >= start && new Date(date) < end;
    return {
      month: start.toLocaleDateString("it-IT", { month: "short", year: "2-digit" }),
      vendite: completed.filter(order => order.paid_at && within(order.paid_at)).length,
      utenti: profiles.filter(profile => within(profile.created_at)).length,
    };
  });
  return { monthly, revenue: completed.reduce((sum, order) => sum + Number(order.amount), 0),
    commission: completed.reduce((sum, order) => sum + Number(order.commission), 0), count: completed.length };
}