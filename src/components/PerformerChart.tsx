import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

import type { Training } from '../types/training';

type PerformerChartProps = {
  trainings: Training[];
};

function PerformerChart({ trainings }: PerformerChartProps) {
  // パフォーマーごとの参加回数を集計
  const performerCounts = trainings.reduce<Record<string, number>>(
    (acc, training) => {
      const name = training.performer || '未設定';

      acc[name] = (acc[name] ?? 0) + 1;

      return acc;
    },
    {}
  );

  // グラフ用の配列に変換して、参加回数順に並べる
  const chartData = Object.entries(performerCounts)
    .map(([performer, count]) => ({
      performer,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  return (
    <section className="chart-section">
      <h2>パフォーマー別参加回数</h2>

      {chartData.length === 0 ? (
        <p>この月の記録はまだありません</p>
      ) : (
        <div className="performer-chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 5, right: 25, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />

              <XAxis
                type="number"
                allowDecimals={false}
              />

              <YAxis
                dataKey="performer"
                type="category"
                width={90}
              />

              <Tooltip
                formatter={(value) => [`${value}回`, '参加回数']}
              />

              <Bar
                dataKey="count"
                fill="#b39ddb"
                radius={[0, 6, 6, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default PerformerChart;