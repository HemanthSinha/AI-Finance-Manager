import { useEffect, useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

/* ================= TYPES ================= */

type ImpactLevel = "high" | "medium" | "positive";

interface AIInsight {
  id: number;
  title: string;
  description: string;
  impact: ImpactLevel;
  savings: number;
}

interface BudgetFromAPI {
  category: string;
  budget: number;
  spent: number;
}

/* ================= USER ================= */

const getUserEmail = (): string | null => {
  const stored = localStorage.getItem("financeai_user");
  return stored ? JSON.parse(stored).email : null;
};

/* ================= COMPONENT ================= */

export default function Insights() {
  const [insights, setInsights] = useState<AIInsight[]>([]);
  const userEmail = getUserEmail();

  /* ---------- Fetch & Generate Insights ---------- */
  useEffect(() => {
    if (!userEmail) return;

    fetch(
      `http://127.0.0.1:8000/budgets?userEmail=${encodeURIComponent(
        userEmail
      )}`
    )
      .then((res) => res.json())
      .then((data: BudgetFromAPI[]) => {
        const generated: AIInsight[] = data
          .map((b, index) => {
            const spent = b.spent ?? 0;
            const budget = b.budget ?? 0;

            if (budget <= 0) return null;

            const diff = spent - budget;
            const percent = Math.round(
              (Math.abs(diff) / budget) * 100
            );

            let impact: ImpactLevel = "positive";
            let title = "";
            let description = "";
            let savings = 0;

            if (diff > budget * 0.2) {
              impact = "high";
              savings = Math.round(diff);
              title = `Reduce ${b.category} Expenses`;
              description = `You spent ₹${spent} on ${b.category}, which is ${percent}% over budget. You could save ₹${savings}+`;
            } else if (diff > 0) {
              impact = "medium";
              savings = Math.round(diff);
              title = `${b.category} Spending Alert`;
              description = `Your ${b.category} expenses slightly exceeded the budget.`;
            } else {
              impact = "positive";
              title = `Great Job on ${b.category}!`;
              description = `You are well within budget for ${b.category}.`;
            }

            return {
              id: index + 1,
              title,
              description,
              impact,
              savings,
            };
          })
          .filter(Boolean) as AIInsight[];

        setInsights(generated);
      })
      .catch((err) =>
        console.error("Failed to generate insights", err)
      );
  }, [userEmail]);

  /* ---------- Chart Data ---------- */
  const savingsData = insights
    .filter((i) => i.savings > 0)
    .map((i) => ({
      category: i.title
        .replace("Reduce ", "")
        .replace(" Expenses", ""),
      potential: i.savings,
    }));

  const totalSavings = savingsData.reduce(
    (sum, s) => sum + s.potential,
    0
  );

  /* ---------- Icons ---------- */
  const getImpactIcon = (impact: ImpactLevel) => {
    switch (impact) {
      case "high":
        return <AlertTriangle className="w-5 h-5 text-warning" />;
      case "positive":
        return <CheckCircle className="w-5 h-5 text-success" />;
      default:
        return <TrendingUp className="w-5 h-5 text-primary" />;
    }
  };

  /* ================= UI ================= */

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Sparkles className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold mb-1">AI Insights</h1>
            <p className="text-muted-foreground">
              Personalized recommendations from your data
            </p>
          </div>
        </div>

        {/* Savings Chart */}
        <Card className="shadow-card border-0">
          <CardHeader>
            <CardTitle>Potential Monthly Savings</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={savingsData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" />
                <YAxis />
                <Tooltip />
                <Bar
                  dataKey="potential"
                  fill="hsl(var(--success))"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Insights Grid */}
        <div className="grid md:grid-cols-2 gap-6">
          {insights.map((insight) => (
            <Card
              key={insight.id}
              className="shadow-card border-0 hover:shadow-elegant"
            >
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  {getImpactIcon(insight.impact)}
                  <div>
                    <h3 className="font-semibold text-lg mb-2">
                      {insight.title}
                    </h3>
                    <p className="text-muted-foreground mb-3">
                      {insight.description}
                    </p>
                    {insight.savings > 0 && (
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-success/10 text-success text-sm">
                        <TrendingUp className="w-4 h-4" />
                        Save ₹{insight.savings}/month
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Summary */}
        <Card className="shadow-card border-0 bg-gradient-accent text-white">
          <CardContent className="p-8 flex justify-between items-center">
            <div>
              <h3 className="text-2xl font-bold mb-2">
                Total Savings Potential
              </h3>
              <p className="opacity-90">
                By following these recommendations
              </p>
            </div>
            <div className="text-right">
              <div className="text-4xl font-bold">
                ₹{totalSavings}
              </div>
              <div className="opacity-90">per month</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
