import { type AgentStats } from "@shared/schema";
import { Bot, Play, MessageSquare, Database } from "lucide-react";

interface AgentStatsProps {
  data: AgentStats;
}

export default function AgentStats({ data: stats }: AgentStatsProps) {
  const statCards = [
    {
      title: "Total Agents",
      value: stats.totalAgents,
      icon: Bot,
      color: "blue",
      subtitle: "+2 this month",
      subtitleColor: "text-accent",
    },
    {
      title: "Active Agents",
      value: stats.activeAgents,
      icon: Play,
      color: "green",
      subtitle: "67% uptime",
      subtitleColor: "text-accent",
    },
    {
      title: "Total Queries",
      value: stats.totalQueries.toLocaleString(),
      icon: MessageSquare,
      color: "purple",
      subtitle: "+12% vs last month",
      subtitleColor: "text-accent",
    },
    {
      title: "Data Sources",
      value: stats.dataSources,
      icon: Database,
      color: "orange",
      subtitle: "Documents indexed",
      subtitleColor: "text-slate-500",
    },
  ];

  const getIconBgColor = (color: string) => {
    const colors = {
      blue: "bg-blue-100 text-primary",
      green: "bg-green-100 text-accent",
      purple: "bg-purple-100 text-purple-600",
      orange: "bg-orange-100 text-orange-600",
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
      {statCards.map((stat, index) => {
        const Icon = stat.icon;
        
        return (
          <div 
            key={stat.title}
            className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm"
            data-testid={`stat-${stat.title.toLowerCase().replace(/\s+/g, '-')}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-600">{stat.title}</p>
                <p className="text-3xl font-bold text-slate-800">{stat.value}</p>
              </div>
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${getIconBgColor(stat.color)}`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className={`font-medium ${stat.subtitleColor}`}>
                {stat.subtitle.includes('+') || stat.subtitle.includes('%') ? (
                  stat.subtitle.split(' ')[0]
                ) : (
                  stat.subtitle
                )}
              </span>
              {stat.subtitle.includes(' ') && (
                <span className="text-slate-500 ml-1">
                  {stat.subtitle.substring(stat.subtitle.indexOf(' '))}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
