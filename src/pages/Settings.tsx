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

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("financeai_user");
    if (stored) setUser(JSON.parse(stored));
  }, []);

  const saveUser = (updated: User) => {
    setUser(updated);
    localStorage.setItem("financeai_user", JSON.stringify(updated));
    toast.success("Settings saved successfully!");
  };

  if (!user) return null;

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
                {user.name.charAt(0)}
              </AvatarFallback>
            </Avatar>

            <Label>Name</Label>
            <Input
              value={user.name}
              onChange={(e) => saveUser({ ...user, name: e.target.value })}
            />

            <Label>Email</Label>
            <Input
              value={user.email}
              onChange={(e) => saveUser({ ...user, email: e.target.value })}
            />
          </CardContent>
        </Card>

        {/* Appearance */}
        <Card className="shadow-card border-0">
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
          </CardHeader>
          <CardContent>
            <Switch
              checked={theme === "dark"}
              onCheckedChange={(v) => setTheme(v ? "dark" : "light")}
            />
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="shadow-card border-0">
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(user.preferences).map(([key, value]) => (
              <div key={key} className="flex justify-between">
                <span>{key}</span>
                <Switch
                  checked={value}
                  onCheckedChange={(checked) =>
                    saveUser({
                      ...user,
                      preferences: {
                        ...user.preferences,
                        [key]: checked,
                      },
                    })
                  }
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
