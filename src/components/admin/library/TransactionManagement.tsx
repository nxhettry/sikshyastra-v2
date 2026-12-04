"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookIssuePage } from "./BookIssuePage";
import { BookReturnPage } from "./BookReturnPage";
import { TransactionHistory } from "./TransactionHistory";
import { BookOpen, BookX, History, ArrowRightLeft } from "lucide-react";

export function TransactionManagement() {
  const [activeTab, setActiveTab] = useState("issue");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Transaction Management
          </h1>
          <p className="text-muted-foreground">
            Issue and return books, manage transactions with barcode scanning
          </p>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <ArrowRightLeft className="h-5 w-5" />
          <span className="text-sm">Real-time processing</span>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="w-full"
      >
        <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
          <TabsTrigger
            value="issue"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white flex items-center gap-2"
          >
            <BookOpen className="h-4 w-4" />
            Issue Books
          </TabsTrigger>
          <TabsTrigger
            value="return"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white flex items-center gap-2"
          >
            <BookX className="h-4 w-4" />
            Return Books
          </TabsTrigger>
          <TabsTrigger
            value="history"
            className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white flex items-center gap-2"
          >
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
        </TabsList>

        {activeTab === "issue" && (
          <div className="mt-4 space-y-4">
            <BookIssuePage />
          </div>
        )}

        {activeTab === "return" && (
          <div className="mt-4 space-y-4">
            <BookReturnPage />
          </div>
        )}

        {activeTab === "history" && (
          <div className="mt-4 space-y-4">
            <TransactionHistory />
          </div>
        )}
      </Tabs>
    </div>
  );
}
