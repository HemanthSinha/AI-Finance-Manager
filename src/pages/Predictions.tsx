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

interface NextDayPrediction {
  expectedSpending: number;
  topCategory: string;
  confidence: number;
}

interface NextWeekPrediction {
  totalExpected: number;
  avgDaily: number;
  dailyForecast: {
    day: string;
    amount: number;
  }[];
}

interface NextMonthPrediction {
  totalProjection: number;
  expectedIncome: number;
  netSavings: number;
  categoryBreakdown: {
    category: string;
    predicted: number;
  }[];
}

interface PredictionsData {
  nextDay: NextDayPrediction;
  nextWeek: NextWeekPrediction;
  nextMonth: NextMonthPrediction;
  insights: Insight[];
}

/* ================= COMPONENT ================= */

export default function Predictions() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [predictions, setPredictions] = useState<PredictionsData | null>(null);

  /* ---------- Fetch from DB ---------- */
  const fetchData = async () => {
    const res = await fetch("http://127.0.0.1:8000/transactions");
    const data = await res.json();
    setTransactions(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    fetchData();
  }, []);

  /* ---------- Prediction Logic ---------- */
  useEffect(() => {
    if (transactions.length === 0) return;

    const expenses = transactions.filter(t => t.type === "expense");
    const incomes = transactions.filter(t => t.type === "income");

    /* ===== Daily averages ===== */
    const dailyMap: Record<string, number> = {};
    expenses.forEach(t => {
      const day = t.date.slice(0, 10);
      dailyMap[day] = (dailyMap[day] || 0) + t.amount;
    });

    const dailyValues = Object.values(dailyMap);
    const avgDaily =
      dailyValues.reduce((s, v) => s + v, 0) / dailyValues.length || 0;

    /* ===== Category totals ===== */
    const categoryMap: Record<string, number> = {};
    expenses.forEach(t => {
      categoryMap[t.category] =
        (categoryMap[t.category] || 0) + t.amount;
    });

    const topCategory =
      Object.entries(categoryMap).sort((a, b) => b[1] - a[1])[0]?.[0] ??
      "N/A";

    /* ===== Monthly averages ===== */
    const monthMap: Record<string, number> = {};
    expenses.forEach(t => {
      const month = t.date.slice(0, 7);
      monthMap[month] = (monthMap[month] || 0) + t.amount;
    });

    const monthlyExpenseAvg =
      Object.values(monthMap).reduce((s, v) => s + v, 0) /
        Object.values(monthMap).length || 0;

    const incomeMap: Record<string, number> = {};
    incomes.forEach(t => {
      const month = t.date.slice(0, 7);
      incomeMap[month] = (incomeMap[month] || 0) + t.amount;
    });

    const monthlyIncomeAvg =
      Object.values(incomeMap).reduce((s, v) => s + v, 0) /
        Object.values(incomeMap).length || 0;

    /* ===== Construct final prediction object ===== */
    setPredictions({
      nextDay: {
        expectedSpending: Math.round(avgDaily),
        topCategory,
        confidence: Math.min(95, 60 + dailyValues.length * 2),
      },
      nextWeek: {
        totalExpected: Math.round(avgDaily * 7),
        avgDaily: Math.round(avgDaily),
        dailyForecast: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
          (day, i) => ({
            day,
            amount: Math.round(avgDaily * (i >= 5 ? 0.9 : 1.05)),
          })
        ),
      },
      nextMonth: {
        totalProjection: Math.round(monthlyExpenseAvg),
        expectedIncome: Math.round(monthlyIncomeAvg),
        netSavings: Math.round(monthlyIncomeAvg - monthlyExpenseAvg),
        categoryBreakdown: Object.entries(categoryMap).map(
          ([category, value]) => ({
            category,
            predicted: Math.round(value),
          })
        ),
      },
      insights: [
        {
          message: `Your average daily spending is ₹${Math.round(avgDaily)}.`,
          trend: "up",
        },
        {
          message: `${topCategory} is your highest expense category.`,
          trend: "up",
        },
        {
          message: `Expected monthly savings: ₹${Math.round(
            monthlyIncomeAvg - monthlyExpenseAvg
          )}.`,
          trend: monthlyIncomeAvg - monthlyExpenseAvg >= 0 ? "down" : "up",
        },
      ],
    });
  }, [transactions]);

  if (!predictions) {
    return (
      <AppLayout>
        <p className="p-6 text-muted-foreground">
          Analysing financial data...
        </p>
      </AppLayout>
    );
  }

  const { nextDay, nextWeek, nextMonth, insights } = predictions;

  /* ================= UI (UNCHANGED STRUCTURE) ================= */

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">AI Predictions</h1>
            <p className="text-muted-foreground">
              Smart forecasts for your finances
            </p>
          </div>
          <Button className="bg-gradient-primary" onClick={fetchData}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Update Forecast
          </Button>
        </div>

        {/* Insights */}
        <div className="grid md:grid-cols-2 gap-4">
          {insights.map((i, idx) => (
            <Card key={idx} className="shadow-card border-0 bg-gradient-hero">
              <CardContent className="pt-6 flex gap-3">
                {i.trend === "up" ? (
                  <TrendingUp className="w-5 h-5 text-warning" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-success" />
                )}
                <p className="text-sm">{i.message}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Next Day */}
        <Card>
          <CardHeader>
            <CardTitle>Next Day</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              ₹{nextDay.expectedSpending}
            </p>
            <p className="text-sm text-muted-foreground">
              Top category: {nextDay.topCategory}
            </p>
          </CardContent>
        </Card>

        {/* Next Week */}
        <Card>
          <CardHeader>
            <CardTitle>Next Week</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={nextWeek.dailyForecast}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Line dataKey="amount" stroke="hsl(var(--primary))" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Next Month */}
        <Card>
          <CardHeader>
            <CardTitle>Next Month</CardTitle>
          </CardHeader>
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
