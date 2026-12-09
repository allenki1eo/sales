"use client";

import Link from "next/link";
import { ArrowRight, ChevronRight, FileText } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/utils";

export interface RecentRequest {
  id: number;
  status: string;
  truck_number: string;
  route: string;
  created_at: string;
  customer_name: string;
  user_name: string;
}

export function RecentRequests({ requests }: { requests: RecentRequest[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <div>
          <CardTitle className="text-base">Recent requests</CardTitle>
          <CardDescription>Latest 10 sales requests</CardDescription>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/requests">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent className="px-2 pb-2 sm:px-3">
        {requests.length === 0 ? (
          <EmptyState icon={FileText} title="No requests yet" description="New sales requests will appear here." />
        ) : (
          <ul className="divide-y">
            {requests.map((r) => (
              <li key={r.id}>
                <Link
                  href={`/requests/${r.id}`}
                  className="flex min-h-[60px] items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
                >
                  <span className="tabular flex h-10 w-12 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground">
                    #{r.id}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{r.customer_name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {[r.route, r.truck_number, formatDate(r.created_at)].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <StatusBadge status={r.status} />
                  <ChevronRight className="hidden h-4 w-4 text-muted-foreground sm:block" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
