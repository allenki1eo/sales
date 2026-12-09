"use client";

import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function OfflineRetry() {
  return (
    <Button className="w-full" onClick={() => window.location.reload()}>
      <RefreshCw className="mr-2 h-4 w-4" />
      Try again
    </Button>
  );
}
