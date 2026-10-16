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

type Props = {
  trainings: Training[];
  selectedPerformer: string;
};

function ProgramChart({
  trainings,
  selectedPerformer,
}: Props) {

  // 選択したパフォーマーの記録を抽出
  const performerTrainings = trainings.filter(
    (training) => training.performer === selectedPerformer
  );

  // プログラムごとの参加回数を集計
  const programCounts = performerTrainings.reduce<Record<string, number>>(
    (counts, training) => {
      const program = training.program || '未設定';

      counts[program] = (counts[program] || 0) + 1;

      return counts;
    },
    {}
  );

  // 参加回数が多い順に並べる
  const chartData = Object.entries(programCounts)
    .map(([program, count]) => ({
      program,
      count,
    }))
    .sort((a, b) => b.count - a.count);

  return (
    <section className="chart-section">
      <h2>プログラム別参加回数</h2>

      {!selectedPerformer || chartData.length === 0 ? (
        <p>この期間の記録はまだありません</p>
      ) : (
        <div
          className="program-chart-container"
          style={{
            height: Math.max(220, chartData.length * 48),
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 5, right: 25, left: 10, bottom: 5 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                horizontal={false}
              />

              <XAxis
                type="number"
                allowDecimals={false}
              />

              <YAxis
                dataKey="program"
                type="category"
                width={110}
              />

              <Tooltip
                formatter={(value) => [`${value}回`, '参加回数']}
              />

              <Bar
                dataKey="count"
                fill="#a58acb"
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

export default ProgramChart;