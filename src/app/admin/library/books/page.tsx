"use client";

import { useState } from "react";
import { AdminLayout } from "../../AdminLayout";
import { Book, Plus, Search } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function BooksPage() {
  const [activeView] = useState<"library_management">("library_management");

  return (
    <AdminLayout activeView={activeView} defaultCollapsed>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Book Management
            </h1>
            <p className="text-muted-foreground">
              Manage your library's book collection, categories, and inventory
            </p>
          </div>
          <div className="flex gap-2">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Book
            </Button>
            <Button variant="outline">
              <Plus className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </div>
        </div>

        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              placeholder="Search books by title, author, or ISBN..."
              className="pl-9"
            />
          </div>
          <Button variant="outline">Filters</Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Books Collection</CardTitle>
            <CardDescription>
              Manage individual books and their copies
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12">
              <Book className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No books found</h3>
              <p className="text-muted-foreground mb-4">
                Start building your library collection by adding your first book
              </p>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Book
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
