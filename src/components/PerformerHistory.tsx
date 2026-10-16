import type { Training } from '../types/training';

type Props = {
  trainings: Training[];
  selectedPerformer: string;
};

function PerformerHistory({
  trainings,
  selectedPerformer,
}: Props) {

  // 選択したパフォーマーの履歴を抽出
  const performerTrainings = trainings
    .filter((training) => training.performer === selectedPerformer)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section className="performer-history">
      <h3>パフォーマー別参加履歴</h3>

      {!selectedPerformer || performerTrainings.length === 0 ? (
        <p>この期間の参加記録はありません</p>
      ) : (
        <>
          <p>参加回数：{performerTrainings.length}回</p>

          <ul className="performer-history-list">
            {performerTrainings.map((training) => (
              <li key={training.id}>
                <div>
                  <strong>
                    {training.program || 'プログラム未設定'}
                  </strong>
                  <span>{training.date}</span>
                </div>

                <span>{training.calories} kcal</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export default PerformerHistory;