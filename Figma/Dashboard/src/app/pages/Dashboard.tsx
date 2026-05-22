import { useState } from "react";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Leaf,
  TrendingUp,
  ShoppingBag,
  Recycle,
  Calendar,
  Package,
  Lightbulb,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Badge } from "../components/ui/badge";

type TimePeriod = "1m" | "3m" | "6m" | "1y";

// Mock radar chart data for different time periods
const radarData = {
  "1m": [
    { subject: "Reusability", value: 65, fullMark: 100 },
    { subject: "Recyclability", value: 72, fullMark: 100 },
    { subject: "Eco Materials", value: 58, fullMark: 100 },
    { subject: "Packaging Impact", value: 80, fullMark: 100 },
    { subject: "Carbon Reduction", value: 70, fullMark: 100 },
  ],
  "3m": [
    { subject: "Reusability", value: 75, fullMark: 100 },
    { subject: "Recyclability", value: 78, fullMark: 100 },
    { subject: "Eco Materials", value: 68, fullMark: 100 },
    { subject: "Packaging Impact", value: 85, fullMark: 100 },
    { subject: "Carbon Reduction", value: 80, fullMark: 100 },
  ],
  "6m": [
    { subject: "Reusability", value: 82, fullMark: 100 },
    { subject: "Recyclability", value: 85, fullMark: 100 },
    { subject: "Eco Materials", value: 75, fullMark: 100 },
    { subject: "Packaging Impact", value: 88, fullMark: 100 },
    { subject: "Carbon Reduction", value: 86, fullMark: 100 },
  ],
  "1y": [
    { subject: "Reusability", value: 88, fullMark: 100 },
    { subject: "Recyclability", value: 90, fullMark: 100 },
    { subject: "Eco Materials", value: 82, fullMark: 100 },
    { subject: "Packaging Impact", value: 92, fullMark: 100 },
    { subject: "Carbon Reduction", value: 91, fullMark: 100 },
  ],
};

// Mock product history data
const productHistory = [
  {
    id: 1,
    name: "Bamboo Toothbrush Set",
    greenScore: 94,
    rating: "Excellent",
    material: "Bamboo",
    date: "Feb 15, 2026",
    icon: "🎋",
  },
  {
    id: 2,
    name: "Reusable Water Bottle",
    greenScore: 91,
    rating: "Excellent",
    material: "Stainless Steel",
    date: "Feb 12, 2026",
    icon: "💧",
  },
  {
    id: 3,
    name: "Organic Cotton Tote Bag",
    greenScore: 88,
    rating: "Very Good",
    material: "Organic Cotton",
    date: "Feb 10, 2026",
    icon: "👜",
  },
  {
    id: 4,
    name: "Glass Food Container Set",
    greenScore: 92,
    rating: "Excellent",
    material: "Recycled Glass",
    date: "Feb 08, 2026",
    icon: "🥡",
  },
  {
    id: 5,
    name: "Beeswax Food Wraps",
    greenScore: 89,
    rating: "Very Good",
    material: "Natural Beeswax",
    date: "Feb 05, 2026",
    icon: "🐝",
  },
  {
    id: 6,
    name: "Compostable Phone Case",
    greenScore: 85,
    rating: "Very Good",
    material: "Plant-Based",
    date: "Feb 01, 2026",
    icon: "📱",
  },
];

// Mock recommendations
const recommendations = [
  {
    id: 1,
    title: "Switch to reusable bottles",
    impact: "Save 156 plastic bottles/year",
    icon: <TrendingUp className="w-5 h-5 text-green-600" />,
  },
  {
    id: 2,
    title: "Reduce plastic packaging",
    impact: "Reduce 12kg CO₂/year",
    icon: <Package className="w-5 h-5 text-emerald-600" />,
  },
  {
    id: 3,
    title: "Choose glass alternatives",
    impact: "100% recyclable materials",
    icon: <Recycle className="w-5 h-5 text-teal-600" />,
  },
];

export default function Dashboard() {
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>("3m");

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-green-50/30 to-emerald-50/30">
      {/* Top Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-10 shadow-sm">
        <div className="max-w-[1440px] mx-auto px-8 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
                <Leaf className="w-6 h-6 text-white" />
              </div>
              <div className="text-xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                Grevo
              </div>
            </div>

            {/* Menu Items */}
            <div className="flex items-center gap-8">
              <Button
                variant="ghost"
                className="font-medium text-green-600 bg-green-50"
              >
                Dashboard
              </Button>
              <Button variant="ghost" className="font-medium text-gray-600">
                Insights
              </Button>
              <Button variant="ghost" className="font-medium text-gray-600">
                Profile
              </Button>
            </div>

            {/* User Avatar */}
            <Avatar className="h-10 w-10 border-2 border-green-100">
              <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=user" />
              <AvatarFallback className="bg-green-100 text-green-700">
                JD
              </AvatarFallback>
            </Avatar>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-[1440px] mx-auto px-8 py-8">
        {/* KPI Cards Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Average GreenScore */}
          <Card className="border-green-200 bg-gradient-to-br from-green-50 to-emerald-50/50 hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-700">
                Average GreenScore
              </CardTitle>
              <div className="h-8 w-8 rounded-lg bg-green-500/10 flex items-center justify-center">
                <Leaf className="h-4 w-4 text-green-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-700">89.2</div>
              <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                <TrendingUp className="h-3 w-3" />
                +5.2% from last month
              </p>
            </CardContent>
          </Card>

          {/* CO₂ Saved */}
          <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50/50 hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-700">
                CO₂ Saved
              </CardTitle>
              <div className="h-8 w-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                <TrendingUp className="h-4 w-4 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-700">42.8 kg</div>
              <p className="text-xs text-blue-600 mt-1">This month</p>
            </CardContent>
          </Card>

          {/* Eco Purchases */}
          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-fuchsia-50/50 hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-700">
                Eco Purchases
              </CardTitle>
              <div className="h-8 w-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
                <ShoppingBag className="h-4 w-4 text-purple-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-700">124</div>
              <p className="text-xs text-purple-600 mt-1">Total products</p>
            </CardContent>
          </Card>

          {/* Reusable Products Count */}
          <Card className="border-teal-200 bg-gradient-to-br from-teal-50 to-emerald-50/50 hover:shadow-lg transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-700">
                Reusable Products
              </CardTitle>
              <div className="h-8 w-8 rounded-lg bg-teal-500/10 flex items-center justify-center">
                <Recycle className="h-4 w-4 text-teal-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-teal-700">87</div>
              <p className="text-xs text-teal-600 mt-1">Active items</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Sustainability History & Product History */}
          <div className="lg:col-span-2 space-y-6">
            {/* Sustainability History Section */}
            <Card className="border-gray-200 shadow-md">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-green-600" />
                  Your Sustainable Consumption History
                </CardTitle>

                {/* Time Filters */}
                <div className="flex gap-2 mt-4">
                  {[
                    { label: "1 Month", value: "1m" as TimePeriod },
                    { label: "3 Months", value: "3m" as TimePeriod },
                    { label: "6 Months", value: "6m" as TimePeriod },
                    { label: "1 Year", value: "1y" as TimePeriod },
                  ].map((period) => (
                    <Button
                      key={period.value}
                      variant={
                        selectedPeriod === period.value ? "default" : "outline"
                      }
                      size="sm"
                      onClick={() => setSelectedPeriod(period.value)}
                      className={
                        selectedPeriod === period.value
                          ? "bg-green-600 hover:bg-green-700 text-white"
                          : "text-gray-600 hover:bg-green-50 hover:text-green-700 border-gray-300"
                      }
                    >
                      {period.label}
                    </Button>
                  ))}
                </div>
              </CardHeader>
              <CardContent>
                {/* Radar Chart */}
                <div className="h-[400px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart
                      cx="50%"
                      cy="50%"
                      outerRadius="75%"
                      data={radarData[selectedPeriod]}
                    >
                      <PolarGrid stroke="#d1fae5" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{ fill: "#374151", fontSize: 12 }}
                      />
                      <PolarRadiusAxis
                        angle={90}
                        domain={[0, 100]}
                        tick={{ fill: "#6b7280", fontSize: 11 }}
                      />
                      <Radar
                        name="Sustainability Score"
                        dataKey="value"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.5}
                      />
                      <Legend
                        wrapperStyle={{
                          paddingTop: "20px",
                          fontSize: "14px",
                          color: "#374151",
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Past Product History Panel */}
            <Card className="border-gray-200 shadow-md">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Package className="w-5 h-5 text-green-600" />
                  Past Product History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
                  {productHistory.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-gray-50 to-green-50/30 border border-gray-200 hover:shadow-md hover:border-green-300 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="text-3xl group-hover:scale-110 transition-transform">
                          {product.icon}
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">
                            {product.name}
                          </div>
                          <div className="text-sm text-gray-500 flex items-center gap-2 mt-1">
                            <span>{product.material}</span>
                            <span>•</span>
                            <span>{product.date}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge
                          variant="outline"
                          className={
                            product.greenScore >= 90
                              ? "bg-green-100 text-green-700 border-green-300"
                              : "bg-emerald-100 text-emerald-700 border-emerald-300"
                          }
                        >
                          {product.rating}
                        </Badge>
                        <div className="text-2xl font-bold text-green-600">
                          {product.greenScore}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Recommendation Insight Panel */}
          <div className="lg:col-span-1">
            <Card className="border-amber-200 bg-gradient-to-br from-amber-50 to-yellow-50/50 shadow-md sticky top-24">
              <CardHeader>
                <CardTitle className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-amber-600" />
                  Eco Insights
                </CardTitle>
                <p className="text-sm text-gray-600 mt-1">
                  Personalized recommendations to boost your sustainability
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="p-4 rounded-xl bg-white border border-amber-200 hover:shadow-md hover:border-amber-300 transition-all cursor-pointer"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5">{rec.icon}</div>
                        <div className="flex-1">
                          <div className="font-semibold text-gray-900 mb-1">
                            {rec.title}
                          </div>
                          <div className="text-sm text-gray-600">
                            {rec.impact}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Additional Info Card */}
                  <div className="mt-6 p-4 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 text-white">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-5 h-5" />
                      <div className="font-semibold">Great Progress!</div>
                    </div>
                    <p className="text-sm text-green-50">
                      You're in the top 15% of sustainable consumers. Keep up
                      the amazing work!
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
