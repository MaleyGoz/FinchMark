/* src/emoji/data/index.ts — 自动汇总所有语言的 Emoji 名称与搜索关键词数据 */

/**
 * Emoji 多语言数据结构
 *
 * 键：语言代码，例如 en-US、zh-CN、ja。
 * 值：对应语言的 Emoji 名称与搜索关键词。
 */
export type EmojiLanguageData = Record<string, string[]>;

/**
 * 自动导入当前目录下所有 emoji-*.ts 文件的默认导出。
 *
 * 新增语言文件时无需修改本文件。
 * 例如：
 * emoji-en-US.ts
 * emoji-zh-CN.ts
 * emoji-zh-TW.ts
 * emoji-ja.ts
 */
const emojiModules = import.meta.glob<EmojiLanguageData>(
    "./emoji-*.ts",
    {
        eager: true,
        import: "default",
    },
);

/**
 * 按语言代码汇总所有 Emoji 数据。
 *
 * 语言代码直接从文件名中提取。
 * 例如 emoji-zh-CN.ts 对应 zh-CN。
 */
export const emojiData: Record<string, EmojiLanguageData> =
    Object.fromEntries(
        Object.entries(emojiModules).flatMap(([path, data]) => {
            const match = path.match(/\/emoji-(.+)\.ts$/);

            if (!match) {
                return [];
            }

            return [[match[1], data]];
        }),
    );

/**
 * 当前已加载的语言代码列表。
 *
 * 随语言文件自动变化，无需手动维护。
 */
export const emojiLanguages = Object.keys(emojiData);
