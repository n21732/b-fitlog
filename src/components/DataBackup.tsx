import { useRef } from 'react';
import type { ChangeEvent } from 'react';
import type { Training } from '../types/training';

type Props = {
  trainings: Training[];
  onImport: (data: Training[]) => void;
};

function DataBackup({ trainings, onImport }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 記録をJSONファイルに保存
  const exportData = () => {
    const json = JSON.stringify(trainings, null, 2);

    const blob = new Blob([json], {
      type: 'application/json',
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `fitlog-backup-${new Date().toLocaleDateString('sv-SE')}.json`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  // JSONファイルを読み込む
  const importData = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    try {
      const text = await file.text();
      const data: unknown = JSON.parse(text);

      // データの形式をチェック
      if (
        !Array.isArray(data) ||
        !data.every(
          (item) =>
            item !== null &&
            typeof item === 'object' &&
            typeof item.id === 'number' &&
            Number.isSafeInteger(item.id) &&
            typeof item.date === 'string' &&
            (item.date === '' || /^\d{4}-\d{2}-\d{2}$/.test(item.date)) &&
            typeof item.performer === 'string' &&
            typeof item.program === 'string' &&
            typeof item.calories === 'number' &&
            Number.isFinite(item.calories) &&
            item.calories >= 0
        )
      ) {
        alert('FitLogのバックアップファイルではありません');
        return;
      }

      // IDが重複していないかチェック
      const ids = data.map((item: Training) => item.id);

      if (new Set(ids).size !== ids.length) {
        alert('ファイル内に重複したIDがあります');
        return;
      }

      const confirmed = window.confirm(
        `現在の${trainings.length}件の記録を、バックアップの${data.length}件で置き換えます。\n現在の記録は上書きされます。続けますか？`
      );

      if (!confirmed) return;

      onImport(data as Training[]);
      alert('バックアップを復元しました！');
    } catch {
      alert('ファイルを読み込めませんでした。JSONファイルを確認してください');
    } finally {
      // 同じファイルを続けて選べるようにする
      event.target.value = '';
    }
  };

return (
  <section className="backup-section">
    <div className="backup-block">
      <h3>バックアップを保存</h3>
      <p>現在の記録をファイルに書き出します。</p>

      <button
        type="button"
        className="backup-button backup-button--export"
        onClick={exportData}
      >
        <span aria-hidden="true">
          <span className="material-symbols-outlined icon" aria-hidden="true"> download</span>
          </span>
        エクスポート
      </button>
    </div>

    <div className="backup-block">
      <h3>バックアップから復元</h3>
      <p>保存したファイルから記録を読み込みます。</p>

      <button
        type="button"
        className="backup-button backup-button--import"
        onClick={() => fileInputRef.current?.click()}
      >
        <span aria-hidden="true">
          <span className="material-symbols-outlined icon">upload</span>
          </span>
        インポート
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={importData}
        hidden
        aria-label="バックアップファイルを選択"
      />
    </div>
  </section>
);
}

export default DataBackup;