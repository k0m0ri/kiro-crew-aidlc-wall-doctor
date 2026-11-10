# Design: memo search

## 方針

- 検索は文字列の部分一致で行う（`String.prototype.includes` 相当）。
- 入力と対象は小文字化して比較する。

## 構成

- `src/index.ts` の `searchMemos` が唯一の公開関数。
