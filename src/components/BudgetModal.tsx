import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

/* ================= CONSTANTS ================= */

const CATEGORY_OPTIONS = [
  { label: "Food", type: "expense" },
  { label: "Transport", type: "expense" },
  { label: "Shopping", type: "expense" },
  { label: "Bills", type: "expense" },
  { label: "Entertainment", type: "expense" },
  { label: "Salary", type: "income" },
  { label: "Freelance", type: "income" },
  { label: "Bonus", type: "income" },
] as const;

type CategoryOption = typeof CATEGORY_OPTIONS[number];

/* ================= TYPES ================= */

interface BudgetForm {
  _id?: string;
  category: string;
  budget: number;
  type: "income" | "expense";
  validTill?: string;
}

interface BudgetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "edit";
  budget?: BudgetForm;
  onDeleted?: () => void;
}

/* ================= HELPERS ================= */

const getUserEmail = (): string | null => {
  const stored = localStorage.getItem("financeai_user");
  return stored ? JSON.parse(stored).email : null;
};

/* ================= COMPONENT ================= */

export function BudgetModal({
  open,
  onOpenChange,
  mode,
  budget,
  onDeleted,
}: BudgetModalProps) {
  const [category, setCategory] = useState<CategoryOption | null>(null);
  const [amount, setAmount] = useState("");
  const [validTill, setValidTill] = useState<Date | undefined>();
  const [loading, setLoading] = useState(false);

  /* ---------- Prefill ---------- */
  useEffect(() => {
    if (budget) {
      setCategory(
        CATEGORY_OPTIONS.find((c) => c.label === budget.category) || null
      );
      setAmount(budget.budget.toString());
      setValidTill(
        budget.validTill ? new Date(budget.validTill) : undefined
      );
    } else {
      setCategory(null);
      setAmount("");
      setValidTill(undefined);
    }
  }, [budget, open]);

  /* ---------- Save ---------- */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!category) return toast.error("Select category");

    const userEmail = getUserEmail();
    if (!userEmail) return toast.error("User not logged in");

    const payload = {
      _id: budget?._id,
      userEmail, // ✅ FIXED
      category: category.label,
      type: category.type,
      budget: Number(amount),
      validTill: validTill ? validTill.toISOString() : null,
    };

    try {
      setLoading(true);
      await fetch(
        mode === "add"
          ? "http://127.0.0.1:8000/add-budget"
          : "http://127.0.0.1:8000/update-budget",
        {
          method: mode === "add" ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      toast.success("Budget saved");
      onOpenChange(false);
    } catch {
      toast.error("Save failed");
    } finally {
      setLoading(false);
    }
  };

  /* ---------- Delete ---------- */
  const handleDelete = async () => {
    if (!budget?._id) return;

    const userEmail = getUserEmail();
    if (!userEmail) return toast.error("User not logged in");

    try {
      await fetch(
        `http://127.0.0.1:8000/delete-budget/${budget._id}?userEmail=${encodeURIComponent(
          userEmail
        )}`,
        { method: "DELETE" }
      );
      toast.success("Budget deleted");
      onDeleted?.();
      onOpenChange(false);
    } catch {
      toast.error("Delete failed");
    }
  };

  /* ================= UI ================= */

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "add" ? "Add Budget" : "Edit Budget"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Category */}
          <div>
            <Label>Category</Label>
            <Select
              value={category?.label}
              onValueChange={(v) =>
                setCategory(CATEGORY_OPTIONS.find((c) => c.label === v)!)
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORY_OPTIONS.map((c) => (
                  <SelectItem key={c.label} value={c.label}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Amount */}
          <div>
            <Label>Budget Amount (₹)</Label>
            <Input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          {/* Valid Till */}
          <div>
            <Label>Valid Till</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {validTill ? format(validTill, "PPP") : "Select date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={validTill}
                  onSelect={setValidTill}
                />
              </PopoverContent>
            </Popover>
          </div>

          <DialogFooter className="flex justify-between">
            {mode === "edit" && (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            )}
            <Button type="submit" disabled={loading}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
