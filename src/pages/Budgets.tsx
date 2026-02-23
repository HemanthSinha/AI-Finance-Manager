import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Plus } from "lucide-react";
import { BudgetModal } from "@/components/BudgetModal";

/* ================= TYPES ================= */

type Budget = {
  _id: string;
  category: string;
  budget: number;
  spent: number;
  type: "income" | "expense";
  validTill?: string;
  expired?: boolean;
};

/* ================= HELPERS ================= */

const getUserEmail = (): string | null => {
  const stored = localStorage.getItem("financeai_user");
  return stored ? JSON.parse(stored).email : null;
};

/* ================= COMPONENT ================= */

export default function Budgets() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState<Budget | undefined>();
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");

  const userEmail = getUserEmail();

  /* ---------- Fetch Budgets ---------- */
  const fetchBudgets = async () => {
    if (!userEmail) return;

    try {
      setLoading(true);
      const res = await fetch(
        `http://127.0.0.1:8000/budgets?userEmail=${encodeURIComponent(
          userEmail
        )}`
      );
      const data = await res.json();
      setBudgets(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch budgets", err);
      setBudgets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, [userEmail]);

  /* ---------- Handlers ---------- */
  const handleAddBudget = () => {
    setModalMode("add");
    setSelectedBudget(undefined);
    setIsBudgetModalOpen(true);
  };

  const handleEditBudget = (budget: Budget) => {
    setModalMode("edit");
    setSelectedBudget(budget);
    setIsBudgetModalOpen(true);
  };

  /* ================= UI ================= */

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Budgets</h1>
            <p className="text-muted-foreground">
              Monitor your spending against budgets
            </p>
          </div>
          <Button className="bg-gradient-primary" onClick={handleAddBudget}>
            <Plus className="w-4 h-4 mr-2" />
            Add Budget
          </Button>
        </div>

        {loading && (
          <p className="text-center text-muted-foreground">
            Loading budgets...
          </p>
        )}

        {/* Budgets Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {budgets.map((budget) => {
            const percentage =
              budget.budget > 0
                ? (budget.spent / budget.budget) * 100
                : 0;

            const isOverBudget = percentage > 100;
            const isNearLimit = percentage > 80 && percentage <= 100;

            return (
              <Card
                key={budget._id}
                className="shadow-card border-0 cursor-pointer hover:shadow-elegant transition-all"
                onClick={() => handleEditBudget(budget)}
              >
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{budget.category}</span>
                    <span
                      className={`text-sm font-normal ${
                        isOverBudget
                          ? "text-destructive"
                          : isNearLimit
                          ? "text-warning"
                          : "text-muted-foreground"
                      }`}
                    >
                      {percentage.toFixed(0)}%
                    </span>
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-4">
                  <Progress
                    value={Math.min(percentage, 100)}
                    className="h-3"
                    indicatorClassName={
                      isOverBudget
                        ? "bg-destructive"
                        : isNearLimit
                        ? "bg-warning"
                        : "bg-success"
                    }
                  />

                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      Spent:{" "}
                      <span className="font-semibold text-foreground">
                        ₹{budget.spent.toFixed(2)}
                      </span>
                    </span>
                    <span className="text-muted-foreground">
                      Budget:{" "}
                      <span className="font-semibold text-foreground">
                        ₹{budget.budget.toFixed(2)}
                      </span>
                    </span>
                  </div>

                  {budget.validTill && (
                    <div className="text-xs text-muted-foreground">
                      Valid till:{" "}
                      {new Date(budget.validTill).toLocaleDateString()}
                    </div>
                  )}

                  {isOverBudget && (
                    <div className="text-sm text-destructive font-medium">
                      ⚠️ Over budget by ₹
                      {(budget.spent - budget.budget).toFixed(2)}
                    </div>
                  )}
                  {isNearLimit && !isOverBudget && (
                    <div className="text-sm text-warning font-medium">
                      ⚠️ Approaching limit
                    </div>
                  )}
                  {!isNearLimit && !isOverBudget && (
                    <div className="text-sm text-success font-medium">
                      ✓ Within budget
                    </div>
                  )}

                  {budget.expired && (
                    <div className="text-xs text-destructive font-medium">
                      ⏰ Budget expired
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Modal */}
        <BudgetModal
          open={isBudgetModalOpen}
          onOpenChange={(open) => {
            setIsBudgetModalOpen(open);
            if (!open) fetchBudgets();
          }}
          mode={modalMode}
          budget={selectedBudget}
          onDeleted={fetchBudgets}
        />
      </div>
    </AppLayout>
  );
}
