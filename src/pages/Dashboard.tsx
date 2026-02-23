import { ElementType, useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Wallet } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

/* ================= TYPES ================= */

type Transaction = {
  _id?: string;
  type: "income" | "expense";
  category: string;
  amount: number;
  date: string;
  paymentMethod?: string;
};

type PieDataItem = {
  name: string;
  value: number;
};

interface StatCardProps {
  title: string;
  value: number;
  icon: ElementType;
}

interface PieCardProps {
  title: string;
  data: PieDataItem[];
  colors: string[];
}

/* ================= HELPERS ================= */

const getUserEmail = (): string | null => {
  const stored = localStorage.getItem("financeai_user");
  return stored ? JSON.parse(stored).email : null;
};

/* ================= COMPONENT ================= */

export default function Dashboard() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  /* ---------- Fetch user transactions ---------- */
  useEffect(() => {
    const userEmail = getUserEmail();
    if (!userEmail) return;

    fetch(
      `http://127.0.0.1:8000/transactions?userEmail=${encodeURIComponent(
        userEmail
      )}`
    )
      .then((res) => res.json())
      .then((data) => setTransactions(Array.isArray(data) ? data : []))
      .catch((err) =>
        console.error("Failed to fetch transactions", err)
      );
  }, []);

  /* ================= CALCULATIONS ================= */

  const totalIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);

  const balance = totalIncome - totalExpense;

  /* ================= SPENDING TRENDS ================= */

  const monthlyData: Record<string, number> = {};
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      const month = new Date(t.date).toLocaleString("default", {
        month: "short",
        year: "numeric",
      });
      monthlyData[month] = (monthlyData[month] || 0) + t.amount;
    });

  const spendingTrendsData = Object.entries(monthlyData).map(
    ([month, amount]) => ({ month, amount })
  );

  /* ================= CATEGORY PIE ================= */

  const categoryMap: Record<string, number> = {};
  transactions
    .filter((t) => t.type === "expense")
    .forEach((t) => {
      categoryMap[t.category] =
        (categoryMap[t.category] || 0) + t.amount;
    });

  const categoryDistributionData: PieDataItem[] = Object.entries(categoryMap).map(
    ([name, value]) => ({ name, value })
  );

  /* ================= PAYMENT METHOD PIE ================= */

  const PAYMENT_METHODS = [
    "UPI",
    "Credit Card",
    "Debit Card",
    "Cash",
    "Net Banking",
  ];

  const paymentMethodData: PieDataItem[] = PAYMENT_METHODS.map((method) => ({
    name: method,
    value: transactions
      .filter(
        (t) => t.type === "expense" && t.paymentMethod === method
      )
      .reduce((s, t) => s + t.amount, 0),
  }));

  const COLORS = [
    "#2563eb",
    "#16a34a",
    "#dc2626",
    "#ca8a04",
    "#7c3aed",
  ];

  /* ================= UI ================= */

  return (
    <AppLayout>
      <div className="space-y-8">
        <h1 className="text-3xl font-bold">Dashboard</h1>

        <div className="grid md:grid-cols-3 gap-6">
          <StatCard title="Total Income" value={totalIncome} icon={TrendingUp} />
          <StatCard title="Total Expenses" value={totalExpense} icon={TrendingDown} />
          <StatCard title="Balance" value={balance} icon={Wallet} />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Spending Trends</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={spendingTrendsData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Line dataKey="amount" stroke="#2563eb" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <PieCard
            title="Category Distribution"
            data={categoryDistributionData}
            colors={COLORS}
          />

          <PieCard
            title="Payment Methods"
            data={paymentMethodData}
            colors={COLORS}
          />
        </div>
      </div>
    </AppLayout>
  );
}

/* ================= SUB COMPONENTS ================= */

function StatCard({ title, value, icon: Icon }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex justify-between">
        <CardTitle className="text-sm">{title}</CardTitle>
        <Icon className="w-5 h-5 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">₹{value.toFixed(2)}</div>
        <p className="text-sm text-success">Live from database</p>
      </CardContent>
    </Card>
  );
}

function PieCard({ title, data, colors }: PieCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" outerRadius={100} label>
              {data.map((_, i) => (
                <Cell key={i} fill={colors[i % colors.length]} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
