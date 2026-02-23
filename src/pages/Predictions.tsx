import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, TrendingUp, TrendingDown } from "lucide-react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

/* ================= TYPES ================= */

type Transaction = {
  amount: number;
  date: string;
  category: string;
  type: "income" | "expense";
};

interface Insight {
  message: string;
  trend: "up" | "down";
}

interface PredictionsData {
  nextDay: { expectedSpending: number; topCategory: string; confidence: number };
  nextWeek: { totalExpected: number; avgDaily: number; dailyForecast: { day: string; amount: number }[] };
  nextMonth: { totalProjection: number; expectedIncome: number; netSavings: number; categoryBreakdown: { category: string; predicted: number }[] };
  insights: Insight[];
}

/* ================= HELPERS ================= */

const getUserEmail = (): string | null => {
  const stored = localStorage.getItem("financeai_user");
  return stored ? JSON.parse(stored).email : null;
};

/* ================= COMPONENT ================= */

export default function Predictions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [predictions, setPredictions] = useState<PredictionsData | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchTransactions = async () => {
    const userEmail = getUserEmail();
    if (!userEmail) return;

    setLoading(true);
    const res = await fetch(
      `http://127.0.0.1:8000/transactions?userEmail=${encodeURIComponent(
        userEmail
      )}`
    );
    const data = await res.json();
    setTransactions(Array.isArray(data) ? data : []);
    setLoading(false);
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  useEffect(() => {
    if (transactions.length === 0) return;

    const expenses = transactions.filter((t) => t.type === "expense");
    const incomes = transactions.filter((t) => t.type === "income");

    const dailyMap: Record<string, number> = {};
    expenses.forEach((t) => {
      const d = t.date.slice(0, 10);
      dailyMap[d] = (dailyMap[d] || 0) + t.amount;
    });

    const avgDaily =
      Object.values(dailyMap).reduce((s, v) => s + v, 0) /
      (Object.values(dailyMap).length || 1);

    const categoryMap: Record<string, number> = {};
    expenses.forEach((t) => {
      categoryMap[t.category] =
        (categoryMap[t.category] || 0) + t.amount;
    });

    const topCategory =
      Object.entries(categoryMap).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "N/A";

    const monthlyExpense =
      Object.values(categoryMap).reduce((s, v) => s + v, 0);

    const monthlyIncome =
      incomes.reduce((s, t) => s + t.amount, 0);

    setPredictions({
      nextDay: {
        expectedSpending: Math.round(avgDaily),
        topCategory,
        confidence: 85,
      },
      nextWeek: {
        totalExpected: Math.round(avgDaily * 7),
        avgDaily: Math.round(avgDaily),
        dailyForecast: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d,i)=>({
          day:d, amount:Math.round(avgDaily*(i>=5?0.9:1.05))
        })),
      },
      nextMonth: {
        totalProjection: Math.round(monthlyExpense),
        expectedIncome: Math.round(monthlyIncome),
        netSavings: Math.round(monthlyIncome - monthlyExpense),
        categoryBreakdown: Object.entries(categoryMap).map(([c,v])=>({
          category:c, predicted:Math.round(v)
        })),
      },
      insights: [
        { message:`Avg daily spend: ₹${Math.round(avgDaily)}`, trend:"up" },
        { message:`Top category: ${topCategory}`, trend:"up" },
        { message:`Expected savings: ₹${Math.round(monthlyIncome - monthlyExpense)}`, trend:"down" },
      ],
    });
  }, [transactions]);

  if (!predictions) {
    return <AppLayout><p className="p-6">Analysing data…</p></AppLayout>;
  }

  const { nextDay, nextWeek, nextMonth, insights } = predictions;

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex justify-between">
          <h1 className="text-3xl font-bold">AI Predictions</h1>
          <Button onClick={fetchTransactions} disabled={loading}>
            <RefreshCw className="w-4 h-4 mr-2" /> Update Forecast
          </Button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {insights.map((i, idx) => (
            <Card key={idx}>
              <CardContent className="flex gap-3 pt-6">
                {i.trend === "up" ? <TrendingUp /> : <TrendingDown />}
                <p>{i.message}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader><CardTitle>Next Week</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={nextWeek.dailyForecast}>
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Line dataKey="amount" stroke="hsl(var(--primary))" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Next Month</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={nextMonth.categoryBreakdown}>
                <XAxis dataKey="category" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="predicted" fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
