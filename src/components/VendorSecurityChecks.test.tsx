import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, it, expect, vi, beforeEach } from "vitest";
import VendorSecurityChecks from "./VendorSecurityChecks";

const mocks = vi.hoisted(() => ({ from: vi.fn(), invoke: vi.fn(), mfa: vi.fn() }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => ({ user: { id: "vendor" } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: mocks.from, functions: { invoke: mocks.invoke }, auth: { mfa: { getAuthenticatorAssuranceLevel: mocks.mfa } },
} }));
// Avoid Radix pointer mechanics in jsdom; real Select is checked in Chromium.
vi.mock("@/components/ui/select", () => ({
  Select: ({ children, value, onValueChange }: any) => <select aria-label="Bozza da controllare" value={value} onChange={e => onValueChange(e.target.value)}><option value="">Seleziona un prodotto</option>{children}</select>,
  SelectTrigger: () => null, SelectValue: () => null,
  SelectContent: ({ children }: any) => <>{children}</>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
}));
const product = { id: "draft", name: "Bozza esempio", status: "draft", description: "Descrizione", category: "app", price: 15, platform: ["windows"], delivery_type: "file", billing_model: "one_time", billing_interval: null, activation_url: null, activation_instructions: null, file_url: "vendor/file", file_scan_status: "clean" };
function mount(products = [product]) {
  const onEdit = vi.fn(), onCompliance = vi.fn();
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <VendorSecurityChecks products={products} loading={false} onEdit={onEdit} onCompliance={onCompliance} onPayments={vi.fn()} />
  </QueryClientProvider>);
  return { onEdit, onCompliance };
}
beforeEach(() => {
  vi.clearAllMocks();
  mocks.from.mockImplementation((table: string) => {
    const chain: any = { select: vi.fn(() => chain), eq: vi.fn(() => chain),
      single: vi.fn(async () => ({ data: product, error: null })), limit: vi.fn(async () => ({ data: [], error: null })) };
    return chain;
  });
  mocks.mfa.mockResolvedValue({ data: { currentLevel: "aal2" }, error: null });
  mocks.invoke.mockResolvedValue({ data: { has_account: true, onboarding_complete: true }, error: null });
});
describe("Scheda sicurezza venditore", () => {
  it("attende la scelta, rilegge i dati ed apre Conformità AI", async () => {
    const { onCompliance } = mount();
    expect(screen.getByRole("button", { name: "Esegui i controlli" })).toBeDisabled();
    expect(mocks.from).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "draft" } });
    fireEvent.click(screen.getByRole("button", { name: "Esegui i controlli" }));
    expect(await screen.findByRole("region", { name: "Esiti dei controlli" })).toBeInTheDocument();
    expect(mocks.invoke).toHaveBeenCalledWith("vendor-onboarding?action=status");
    fireEvent.click(screen.getByRole("button", { name: "Apri Conformità AI" }));
    expect(onCompliance).toHaveBeenCalledOnce();
  });
  it("non mostra esiti confermati quando Stripe non risponde", async () => {
    mocks.invoke.mockResolvedValue({ data: null, error: new Error("Offline") });
    mount();
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "draft" } });
    fireEvent.click(screen.getByRole("button", { name: "Esegui i controlli" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Nessun esito viene confermato");
    expect(screen.queryByRole("region", { name: "Esiti dei controlli" })).not.toBeInTheDocument();
  });
  it("nasconde gli esiti precedenti durante una nuova lettura fallita", async () => {
    mount();
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "draft" } });
    fireEvent.click(screen.getByRole("button", { name: "Esegui i controlli" }));
    await screen.findByRole("region", { name: "Esiti dei controlli" });
    mocks.invoke.mockResolvedValue({ data: {}, error: null });
    fireEvent.click(screen.getByRole("button", { name: "Esegui i controlli" }));
    await screen.findByRole("alert");
    await waitFor(() => expect(screen.queryByRole("region", { name: "Esiti dei controlli" })).not.toBeInTheDocument());
  });
  it("non propone prodotti pubblicati", () => {
    mount([{ ...product, status: "published" }]);
    expect(screen.getByText(/Nessuna bozza da controllare/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Esegui i controlli" })).toBeDisabled();
  });
});