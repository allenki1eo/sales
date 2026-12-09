"use client";

import Link from "next/link";
import { Calendar, FilePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/ui/page-header";
import { useAppUser } from "@/lib/use-app-user";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function DashboardHeader({
  months,
  selectedMonth,
  onMonthChange,
}: {
  months: { value: string; label: string }[];
  selectedMonth: string;
  onMonthChange: (v: string) => void;
}) {
  const { user } = useAppUser();
  const first = user?.name?.split(" ")[0];
  return (
    <PageHeader
      title={first ? `${greeting()}, ${first}` : "Dashboard"}
      description={new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
      actions={
        <>
          <Select value={selectedMonth} onValueChange={onMonthChange}>
            <SelectTrigger className="w-full sm:w-48" aria-label="Month for monthly figures">
              <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((m) => (
                <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button asChild className="hidden lg:inline-flex">
            <Link href="/requests/new">
              <FilePlus className="h-4 w-4" />
              New request
            </Link>
          </Button>
        </>
      }
    />
  );
}

export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
