import { AppLayout } from "@/components/layout/AppLayout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useTheme } from "@/hooks/use-theme";
import { useEffect, useState } from "react";
import { toast } from "sonner";

/* ================= TYPES ================= */

interface User {
  name: string;
  email: string;
  password: string;
  preferences: {
    budgetAlerts: boolean;
    aiInsights: boolean;
    transactionUpdates: boolean;
  };
}

/* ================= COMPONENT ================= */

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const [user, setUser] = useState<User | null>(null);
  const [draft, setDraft] = useState<User | null>(null);

  /* ---------- Load User ---------- */
  useEffect(() => {
    const stored = localStorage.getItem("financeai_user");
    if (stored) {
      const parsed = JSON.parse(stored);
      setUser(parsed);
      setDraft(parsed);
    }
  }, []);

  /* ---------- Save ---------- */
  const handleSave = () => {
    if (!draft) return;
    localStorage.setItem("financeai_user", JSON.stringify(draft));
    setUser(draft);
    toast.success("Settings saved successfully!");
  };

  if (!draft) return null;

  /* ================= UI ================= */

  return (
    <AppLayout>
      <div className="space-y-6 max-w-4xl">
        <h1 className="text-3xl font-bold">Settings</h1>

        {/* Profile */}
        <Card className="shadow-card border-0">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Update your personal information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Avatar className="w-20 h-20">
              <AvatarFallback className="bg-gradient-primary text-white text-2xl">
                {draft.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={draft.name}
                onChange={(e) =>
                  setDraft({ ...draft, name: e.target.value })
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={draft.email}
                onChange={(e) =>
                  setDraft({ ...draft, email: e.target.value })
                }
              />
            </div>

            <Button onClick={handleSave}>Save Changes</Button>
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="shadow-card border-0">
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <CardDescription>Customize theme</CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span>{theme === "dark" ? "Dark Mode" : "Light Mode"}</span>
            <Switch
              checked={theme === "dark"}
              onCheckedChange={(v) => setTheme(v ? "dark" : "light")}
            />
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
