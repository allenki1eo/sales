"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Plus, Trash2, Loader2, TruckIcon, User, MapPin, Package, CalendarIcon, AlertTriangle, CloudOff, Info,
} from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { Money } from "@/components/ui/money";
import { PageHeader } from "@/components/ui/page-header";
import { CustomerCombobox } from "@/components/requests/customer-combobox";
import { QuantityStepper } from "@/components/requests/quantity-stepper";
import { cn, formatCurrency } from "@/lib/utils";
import { toast } from "sonner";
import { loadSnapshot, priceFor, type SalesSnapshot, type SnapshotCustomer } from "@/lib/offline-snapshot";
import { enqueueRequest, newClientRef } from "@/lib/offline-queue";
import { useAppUser, useOnline } from "@/lib/use-app-user";

type Customer = SnapshotCustomer;

const MAX_QTY = 1_000_000;

const schema = z.object({
  customer_id: z.string().min(1, "Choose a customer"),
  request_date: z.string().min(1, "Pick the request date"),
  truck_number: z.string().trim().min(1, "Enter the truck number"),
  driver_name: z.string().trim().min(1, "Enter the driver's name"),
  route: z.string().trim().min(1, "Enter the route"),
  items: z.array(z.object({
    product_id: z.string().min(1, "Choose a product"),
    quantity: z.number({ invalid_type_error: "Enter the number of cartons" })
      .int("Cartons must be a whole number")
      .min(1, "At least 1 carton")
      .max(MAX_QTY, "That's more cartons than allowed"),
    unit_price: z.number({ invalid_type_error: "Enter a price" }).min(0, "Price can't be negative"),
  })).min(1, "Add at least one product"),
});

type FormData = z.infer<typeof schema>;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="flex items-center gap-1.5 text-sm text-destructive">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {message}
    </p>
  );
}

function SectionTitle({ step, icon: Icon, children }: { step: number; icon: typeof User; children: React.ReactNode }) {
  return (
    <CardTitle className="flex items-center gap-2.5 text-base">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{step}</span>
      <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      {children}
    </CardTitle>
  );
}

export default function NewRequestPage() {
  const router = useRouter();
  const { user } = useAppUser();
  const online = useOnline();
  const [snapshot, setSnapshot] = useState<SalesSnapshot | null>(null);
  const [stale, setStale] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const clientRef = useRef(newClientRef());
  const customerInputRef = useRef<HTMLInputElement>(null);
  const customers = snapshot?.customers ?? [];
  const products = snapshot?.products ?? [];
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const { register, control, handleSubmit, watch, setValue, reset, formState: { errors, isSubmitted } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      request_date: localToday,
      items: [{ product_id: "", quantity: 1, unit_price: 0 }],
    },
  });

  const watchedDate = watch("request_date");

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const watchedItems = watch("items");

  // One request for customers + products + prices (was three), kept on the
  // device so the form still opens and prices correctly with no signal.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    loadSnapshot(user.id).then((r) => {
      if (cancelled) return;
      if (r) {
        setSnapshot(r.snapshot);
        setStale(r.stale);
        setLoadError(false);
      } else {
        setLoadError(true);
      }
    });
    return () => { cancelled = true; };
    // Reload when connectivity returns so prices are fresh again.
  }, [user?.id, online]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCustomerSelect = (customer: Customer) => {
    if (selectedCustomer?.id === customer.id) return;
    setSelectedCustomer(customer);
    setValue("customer_id", String(customer.id), { shouldValidate: isSubmitted });
    // Prices depend on the customer, so start the product list again.
    setValue("items", [{ product_id: "", quantity: 1, unit_price: 0 }]);
  };

  const handleProductChange = (index: number, productId: string) => {
    const price = snapshot && selectedCustomer
      ? priceFor(snapshot, selectedCustomer.id, Number(productId))
      : 0;
    setValue(`items.${index}.product_id`, productId, { shouldValidate: isSubmitted });
    setValue(`items.${index}.unit_price`, price, { shouldValidate: isSubmitted });
  };

  const setQuantity = (index: number, q: number) =>
    setValue(`items.${index}.quantity`, q, { shouldValidate: isSubmitted, shouldDirty: true });

  const grossTotal = watchedItems.reduce((sum, item) => sum + (item.quantity || 0) * (item.unit_price || 0), 0);
  const isExport = selectedCustomer?.is_export;
  const subtotal = isExport ? grossTotal : grossTotal / 1.18;
  const vatAmount = isExport ? 0 : subtotal * 0.18;
  const totalCartons = watchedItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
  const efdCharge = selectedCustomer?.charges_efd
    ? totalCartons * (selectedCustomer.efd_profit_per_carton || 0)
    : 0;
  const total = grossTotal + efdCharge;
  const lineCount = watchedItems.filter((i) => i.product_id).length;

  const resetForm = () => {
    reset({
      customer_id: "",
      request_date: localToday,
      truck_number: "",
      driver_name: "",
      route: "",
      items: [{ product_id: "", quantity: 1, unit_price: 0 }],
    });
    setSelectedCustomer(null);
    clientRef.current = newClientRef();
  };

  const onInvalid = (errs: FieldErrors<FormData>) => {
    const count =
      ["customer_id", "request_date", "truck_number", "driver_name", "route"].filter((k) => k in errs).length +
      (Array.isArray(errs.items) ? errs.items.filter(Boolean).length : errs.items ? 1 : 0);
    toast.error(count > 1 ? `Please fix ${count} highlighted fields` : "Please fix the highlighted field");
    if (errs.customer_id) customerInputRef.current?.focus();
  };

  const onSubmit = async (data: FormData) => {
    setSubmitting(true);
    const payload = {
      client_ref: clientRef.current,
      customer_id: parseInt(data.customer_id),
      request_date: data.request_date,
      truck_number: data.truck_number,
      driver_name: data.driver_name,
      route: data.route,
      items: data.items.map((i) => ({
        product_id: parseInt(i.product_id),
        quantity: i.quantity,
        unit_price: i.unit_price,
      })),
    };

    try {
      let res: Response | null = null;
      try {
        // A weak connection can hang instead of failing; give up after 20s and
        // queue it. Safe: the server de-duplicates on client_ref.
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 20_000);
        res = await fetch("/api/requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: ctrl.signal,
        }).finally(() => clearTimeout(timer));
      } catch {
        res = null; // network failure or timeout
      }

      if (res === null) {
        // No connection: keep the request on this device and send it later.
        // The same client_ref is reused, so it can never be created twice.
        const saved = user && await enqueueRequest(user.id, payload, {
          customer_name: selectedCustomer?.name ?? "Customer",
          cartons: totalCartons,
          total,
        });
        if (saved) {
          toast.success("Saved on this device. It will be sent automatically when you're back online.", { duration: 6000 });
          resetForm();
          // Scroll to the top so the "waiting to send" notice is visible.
          document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          toast.error("No connection, and this device couldn't save the request. Please try again when online.");
        }
        return;
      }

      if (res.ok) {
        const { id } = await res.json();
        toast.success("Request created successfully");
        clientRef.current = newClientRef();
        router.push(`/requests/${id}`);
      } else {
        const err = await res.json().catch(() => null);
        toast.error(err?.error || "Failed to create request");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const loading = !snapshot && !loadError;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="New sales request" description="Customer, delivery details and products. Totals update as you go." />

      {stale && snapshot && (
        <div role="status" className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
          <CloudOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            Using prices saved on this device
            {" "}({new Date(snapshot.generated_at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}).
            They&apos;re checked again when you reconnect.
          </p>
        </div>
      )}
      {loadError && !snapshot && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>
            {online
              ? "Couldn't load customers and products. Please refresh."
              : "You're offline and this device has no saved customers yet. Open this page once while online."}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="space-y-5" noValidate>
        {/* 1. Customer */}
        <Card>
          <CardHeader className="pb-3">
            <SectionTitle step={1} icon={User}>Customer</SectionTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <Skeleton className="h-12 w-full" />
            ) : (
              <CustomerCombobox
                customers={customers}
                value={selectedCustomer}
                onSelect={handleCustomerSelect}
                invalid={!!errors.customer_id}
                errorId="customer-error"
                inputRef={customerInputRef}
              />
            )}
            <input type="hidden" {...register("customer_id")} />
            <FieldError id="customer-error" message={errors.customer_id?.message} />

            {selectedCustomer && (
              <div className="flex flex-wrap gap-2 text-xs">
                {selectedCustomer.location && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1">
                    <MapPin className="h-3 w-3" aria-hidden="true" />{selectedCustomer.location}
                  </span>
                )}
                <span className={cn(
                  "rounded-full px-2.5 py-1 font-medium",
                  selectedCustomer.is_export
                    ? "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                )}>
                  {selectedCustomer.is_export ? "Export · no VAT" : "Local · 18% VAT"}
                </span>
                {!!selectedCustomer.charges_efd && (
                  <span className="rounded-full bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 dark:text-amber-300">
                    EFD {formatCurrency(selectedCustomer.efd_profit_per_carton)} / carton
                  </span>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 2. Delivery */}
        <Card>
          <CardHeader className="pb-3">
            <SectionTitle step={2} icon={TruckIcon}>Delivery details</SectionTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="request_date_btn">Request date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    id="request_date_btn"
                    type="button"
                    variant="outline"
                    aria-invalid={!!errors.request_date || undefined}
                    className={cn("w-full justify-start text-left font-normal", !watchedDate && "text-muted-foreground")}
                  >
                    <CalendarIcon className="h-4 w-4" aria-hidden="true" />
                    {watchedDate ? format(new Date(watchedDate + "T00:00:00"), "EEE, dd MMM yyyy") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={watchedDate ? new Date(watchedDate + "T00:00:00") : undefined}
                    onSelect={(d) => {
                      if (!d) return;
                      const yyyy = d.getFullYear();
                      const mm = String(d.getMonth() + 1).padStart(2, "0");
                      const dd = String(d.getDate()).padStart(2, "0");
                      setValue("request_date", `${yyyy}-${mm}-${dd}`, { shouldValidate: isSubmitted });
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              <FieldError id="request_date-error" message={errors.request_date?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="truck_number">Truck number</Label>
              <Input
                id="truck_number"
                placeholder="e.g. T123 ABC"
                autoCapitalize="characters"
                autoComplete="off"
                aria-invalid={!!errors.truck_number || undefined}
                aria-describedby={errors.truck_number ? "truck_number-error" : undefined}
                {...register("truck_number")}
              />
              <FieldError id="truck_number-error" message={errors.truck_number?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="driver_name">Driver name</Label>
              <Input
                id="driver_name"
                placeholder="Driver's full name"
                autoCapitalize="words"
                autoComplete="off"
                aria-invalid={!!errors.driver_name || undefined}
                aria-describedby={errors.driver_name ? "driver_name-error" : undefined}
                {...register("driver_name")}
              />
              <FieldError id="driver_name-error" message={errors.driver_name?.message} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="route">Route</Label>
              <Input
                id="route"
                placeholder="e.g. Shinyanga – Mwanza"
                autoComplete="off"
                aria-invalid={!!errors.route || undefined}
                aria-describedby={errors.route ? "route-error" : undefined}
                {...register("route")}
              />
              <FieldError id="route-error" message={errors.route?.message} />
            </div>
          </CardContent>
        </Card>

        {/* 3. Products */}
        <Card>
          <CardHeader className="pb-3">
            <SectionTitle step={3} icon={Package}>Products</SectionTitle>
            {!selectedCustomer && (
              <p className="flex items-center gap-1.5 pt-1 text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
                Choose a customer first so the right prices fill in.
              </p>
            )}
          </CardHeader>
          <CardContent className="space-y-3">
            <ul className="space-y-3">
              {fields.map((field, index) => {
                const item = watchedItems[index];
                const itemErr = errors.items?.[index];
                const lineTotal = (item?.quantity || 0) * (item?.unit_price || 0);
                const qtyReg = register(`items.${index}.quantity`, { valueAsNumber: true });
                return (
                  <li key={field.id} className="rounded-xl border bg-muted/30 p-3 sm:p-4">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <Label className="sr-only" htmlFor={`product-${index}`}>Product {index + 1}</Label>
                        <Select
                          onValueChange={(v) => handleProductChange(index, v)}
                          value={item?.product_id || ""}
                        >
                          <SelectTrigger
                            id={`product-${index}`}
                            aria-invalid={!!itemErr?.product_id || undefined}
                            className={cn("bg-background font-medium", itemErr?.product_id && "border-destructive")}
                          >
                            <SelectValue placeholder="Choose a product" />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map((p) => (
                              <SelectItem
                                key={p.id}
                                value={String(p.id)}
                                className="min-h-[44px]"
                              >
                                {p.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FieldError id={`product-${index}-error`} message={itemErr?.product_id?.message} />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => remove(index)}
                        disabled={fields.length === 1}
                        aria-label={`Remove product ${index + 1}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-3">
                      <div className="space-y-1.5">
                        <span className="block text-xs font-medium text-muted-foreground">Cartons</span>
                        <QuantityStepper
                          label={`Cartons for product ${index + 1}`}
                          value={item?.quantity ?? 0}
                          onChange={(q) => setQuantity(index, q)}
                          max={MAX_QTY}
                          invalid={!!itemErr?.quantity}
                          inputProps={qtyReg}
                        />
                      </div>
                      <div className="min-w-0 space-y-1.5">
                        <Label htmlFor={`price-${index}`} className="block truncate text-xs font-medium text-muted-foreground">
                          Unit price<span className="hidden sm:inline"> {isExport ? "(no VAT)" : "(incl. VAT)"}</span>
                        </Label>
                        <div className="relative">
                          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">TSh</span>
                          <Input
                            id={`price-${index}`}
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            placeholder="0"
                            aria-invalid={!!itemErr?.unit_price || undefined}
                            className="tabular bg-background pl-11"
                            {...register(`items.${index}.unit_price`, { valueAsNumber: true })}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-dashed pt-2.5 text-sm">
                      <span className="tabular text-muted-foreground">
                        {(item?.quantity || 0).toLocaleString()} × {formatCurrency(item?.unit_price || 0)}
                      </span>
                      <Money value={lineTotal} className="text-base font-semibold" />
                    </div>
                    <div className="mt-1 space-y-1">
                      <FieldError id={`qty-${index}-error`} message={itemErr?.quantity?.message} />
                      <FieldError id={`price-${index}-error`} message={itemErr?.unit_price?.message} />
                    </div>
                  </li>
                );
              })}
            </ul>
            {errors.items?.root && <FieldError id="items-error" message={errors.items.root.message} />}
            {typeof errors.items?.message === "string" && <FieldError id="items-error2" message={errors.items.message} />}

            <Button
              type="button"
              variant="outline"
              className="w-full border-dashed"
              onClick={() => append({ product_id: "", quantity: 1, unit_price: 0 })}
            >
              <Plus className="h-4 w-4" />
              Add another product
            </Button>
          </CardContent>
        </Card>

        {/* Summary */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Cartons</dt>
                <dd className="tabular font-medium">{totalCartons.toLocaleString()}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Subtotal {isExport ? "" : "(excl. VAT)"}</dt>
                <dd className="tabular font-medium">{formatCurrency(subtotal)}</dd>
              </div>
              {!isExport && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">VAT (18%)</dt>
                  <dd className="tabular font-medium">{formatCurrency(vatAmount)}</dd>
                </div>
              )}
              {!!selectedCustomer?.charges_efd && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">
                    EFD charge <span className="text-xs">({formatCurrency(selectedCustomer.efd_profit_per_carton)} × {totalCartons.toLocaleString()} ctn)</span>
                  </dt>
                  <dd className="tabular font-medium">{formatCurrency(efdCharge)}</dd>
                </div>
              )}
              <div className="flex justify-between gap-4 border-t pt-3 text-base font-semibold">
                <dt>Total {isExport ? "" : "(incl. VAT)"}</dt>
                <dd className="tabular text-primary">{formatCurrency(total)}</dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Sticky total + submit: sits above the phone tab bar, pinned to the bottom on desktop */}
        {/* Sticky offsets are measured from main's padded content box, hence the negative values. */}
        <div className="sticky bottom-[-1rem] z-20 lg:bottom-[-1.5rem]">
          <div className="flex items-center gap-3 rounded-2xl border bg-card/95 p-3 pl-4 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-card/85">
            <div className="min-w-0 flex-1" aria-live="polite">
              <p className="text-xs text-muted-foreground">
                Total{isExport ? "" : " incl. VAT"} · {totalCartons.toLocaleString()} ctn
                <span className="hidden sm:inline">{lineCount ? ` · ${lineCount} product${lineCount > 1 ? "s" : ""}` : ""}</span>
              </p>
              <Money value={total} className="text-xl font-semibold sm:text-2xl" />
            </div>
            <Button type="button" variant="ghost" className="hidden sm:inline-flex" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={submitting || loading} className="shrink-0 px-5">
              {submitting ? (
                <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Saving…</>
              ) : online ? (
                "Create request"
              ) : (
                <><CloudOff className="h-4 w-4" aria-hidden="true" />Save offline</>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
