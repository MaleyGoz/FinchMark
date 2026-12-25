/* src/emoji/categories.ts — Emoji 角色、分类及分类精选 Emoji 配置 */

/**
 * Emoji 分类配置
 */
interface EmojiCategory {
    id: string;
    nameKey: string;
    emojis: readonly string[];
}

/**
 * Emoji 角色配置
 */
interface EmojiRole {
    id: string;
    nameKey: string;
    descriptionKey: string;
    categories: readonly EmojiCategory[];
}

/**
 * Emoji 角色与分类
 *
 * 每个角色固定包含 8 个分类。
 * 每个角色的第一个分类均为「状态与提示」。
 * 每个分类收录 8～40 个 Emoji，按照常用程度排列。
 * 同一角色内，一个 Emoji 只归属一个分类。
 * 不同角色之间允许出现相同 Emoji。
 *
 * 本文件直接保存 Emoji 字符，不依赖其他文件。
 * Emoji 基础数据、搜索关键词和智能推荐数据由 data.ts 独立维护。
 */
export const emojiRoles = [
    // ========================================================================
    // 1. 默认
    // ========================================================================
    {
        id: "default",
        nameKey: "emoji.role.default",
        descriptionKey: "emoji.roleDescription.default",
        categories: [
            {
                id: "status",
                nameKey: "emoji.category.status",
                // 共 17 个：大众高频状态反馈，点到为止，不硬凑
                emojis: [
                    "💡", "⚠️", "❗", "❓", "✅", "❌", "🔥", "⭐",
                    "🟢", "🔔", "🚫", "💯", "❤️", "💔", "👀", "🤔",
                    "🆕",
                ],
            },
            {
                id: "documents",
                nameKey: "emoji.category.default.documents",
                // 共 19 个：文档、资料、阅读与附件
                emojis: [
                    "🧾", "📄", "📖", "📚", "📁", "📂", "📋", "🔖",
                    "📰", "✉️", "📦", "🗂️", "📊", "🗑️", "🏷️", "🖊️",
                    "📎", "📓", "📑",
                ],
            },
            {
                id: "tasks",
                nameKey: "emoji.category.default.tasks",
                // 共 20 个：目标、进程、奖赏与执行，适合写待办和复盘
                emojis: [
                    "🎯", "🚀", "🏁", "🚩", "⏳", "🔄", "📈", "📉",
                    "🏆", "🥇", "🥈", "🥉", "💪", "⚡", "✨", "🙌",
                    "🔧", "🛠️", "📅", "🧱",
                ],
            },
            {
                id: "schedule",
                nameKey: "emoji.category.default.schedule",
                // 共 21 个：日历、钟表、日夜更替与天气，写日记必备
                emojis: [
                    "📆", "🗓️", "⏰", "⌛", "⏱️", "🕒", "🕰️", "🌅",
                    "🌇", "🌙", "☀️", "🌃", "🌤️", "🌧️", "❄️", "⛈️",
                    "🌪️", "🌈", "🎂", "🎉", "🕛",
                ],
            },
            {
                id: "communication",
                nameKey: "emoji.category.default.communication",
                // 共 24 个：语言交流、手势反馈与情绪表达
                emojis: [
                    "💬", "🗨️", "🗣️", "💭", "👍", "👎", "👏", "🙏",
                    "🤝", "🙋", "👋", "👌", "✌️", "🤞", "🫡", "😊",
                    "😂", "😭", "🥰", "😡", "😱", "😴", "🤯", "🫶",
                ],
            },
            {
                id: "daily",
                nameKey: "emoji.category.default.daily",
                // 共 24 个：吃喝玩乐、购物与家居生活
                emojis: [
                    "🏠", "🏡", "🛏️", "🛋️", "🚿", "🧹", "🛒", "🛍️",
                    "💰", "💳", "🍽️", "☕", "🍵", "🍎", "🍔", "🍕",
                    "🍰", "🎁", "🍺", "🧸", "🧼", "🪥", "🧻", "🪴",
                ],
            },
            {
                id: "nature",
                nameKey: "emoji.category.default.nature",
                // 共 22 个：植物、风景、动物与出行工具
                emojis: [
                    "🌳", "🌿", "🌲", "🌴", "🌱", "🌸", "🌻", "🌹",
                    "🌷", "🌼", "🌊", "🏖️", "⛰️", "🏔️", "🐶", "🐱",
                    "🐼", "🐦", "✈️", "🚗", "🚆", "🧭",
                ],
            },
            {
                id: "creativity",
                nameKey: "emoji.category.default.creativity",
                // 共 18 个：绘画、写作、摄影、影音与娱乐
                emojis: [
                    "🎨", "✏️", "✍️", "🖌️", "🖍️", "📷", "📸", "🎬",
                    "🎥", "📹", "🎵", "🎶", "🎧", "🎸", "🎹", "🎮",
                    "🧩", "🪄",
                ],
            },
        ],
    },

    // ========================================================================
    // 2. 技术与研发
    // ========================================================================
    {
        id: "technical",
        nameKey: "emoji.role.technical",
        descriptionKey: "emoji.roleDescription.technical",
        categories: [
            {
                id: "status",
                nameKey: "emoji.category.status",
                // 共 17 个：系统状态、运行状态、异常与提示
                emojis: [
                    "💡", "⚠️", "❗", "❓", "✅", "❌", "🚫", "🔔",
                    "⭐", "🔴", "🟡", "🟢", "💯", "⏳", "💤", "🆕",
                    "🧊",
                ],
            },
            {
                id: "development",
                nameKey: "emoji.category.technical.development",
                // 共 17 个：编程、开发环境、代码与数据管理
                emojis: [
                    "💻", "🖥️", "⌨️", "🖱️", "🧑‍💻", "⚙️", "📝",
                    "📟", "🖲️", "🧮", "🗃️", "🗄️", "🤖", "🧑‍🔬",
                    "🗒️", "📜", "🔢",
                ],
            },
            {
                id: "devices",
                nameKey: "emoji.category.technical.devices",
                // 共 17 个：电子设备、外设、存储与电源
                emojis: [
                    "📱", "☎️", "📞", "📺", "📻", "🖨️", "💾", "💿",
                    "📀", "🔌", "🔋", "🔦", "🔊", "🎛️", "🎚️", "🕹️",
                    "🪫",
                ],
            },
            {
                id: "engineering",
                nameKey: "emoji.category.technical.engineering",
                // 共 17 个：机械、工具、工程设计与制造研发
                emojis: [
                    "🔩", "⚒️", "🔨", "🪛", "🧲", "🧰", "🧱", "🏗️",
                    "⚗️", "📐", "📏", "🔬", "🪚", "🧑‍🔧", "🦾",
                    "🏭", "🪜",
                ],
            },
            {
                id: "debugging",
                nameKey: "emoji.category.technical.debugging",
                // 共 17 个：软件测试、缺陷定位、故障诊断与修复
                emojis: [
                    "🐛", "🔍", "🔎", "🧯", "🩹", "🧹", "🧪", "🧫",
                    "🕵️", "🚨", "🆘", "💥", "🩺", "🪲", "🧩",
                    "🧠", "🧼",
                ],
            },
            {
                id: "network",
                nameKey: "emoji.category.technical.network",
                // 共 17 个：互联网、网络连接、通信与数据传输
                emojis: [
                    "🌐", "🔗", "🛰️", "📶", "🌍", "🌎", "🌏", "📨",
                    "📩", "📤", "📥", "🔀", "📡", "🛜", "🕸️", "🪢",
                    "📧",
                ],
            },
            {
                id: "security",
                nameKey: "emoji.category.technical.security",
                // 共 18 个：身份认证、加密、防护、隐私与访问控制
                emojis: [
                    "🔒", "🔓", "🔐", "🔑", "🛡️", "👁️", "🚪", "⛔",
                    "🚷", "🔏", "🪪", "🕶️", "🧿", "🗝️", "🫆",
                    "🚳", "🚭", "📴",
                ],
            },
            {
                id: "release",
                nameKey: "emoji.category.technical.release",
                // 共 17 个：软件构建、打包、部署、上线与版本发布
                emojis: [
                    "📦", "🚀", "🏷️", "🔖", "🔄", "🏁", "📬", "📮",
                    "🗜️", "🛫", "🛬", "🎉", "⏩", "⏪", "▶️", "⏸️",
                    "⏹️",
                ],
            },
        ],
    },

    // ========================================================================
    // 3. 商务与管理
    // ========================================================================
    {
        id: "business",
        nameKey: "emoji.role.business",
        descriptionKey: "emoji.roleDescription.business",
        categories: [
            {
                id: "status",
                nameKey: "emoji.category.status",
                // 共 17 个：经营状态、工作反馈、风险与决策提示
                emojis: [
                    "💡", "⚠️", "❗", "❓", "✅", "❌", "🚫", "🔔",
                    "⭐", "🔴", "🟡", "🟢", "💯", "🔥", "📌", "🆕",
                    "❕",
                ],
            },
            {
                id: "projects",
                nameKey: "emoji.category.business.projects",
                // 共 20 个：项目目标、计划、进度、里程碑与成果
                emojis: [
                    "🎯", "🚀", "🏁", "📍", "⏳", "📊", "📈", "📉",
                    "🏆", "🥇", "🗓️", "🧩", "🪜", "🛤️", "🔄", "📐",
                    "🧭", "🏗️", "🚩", "🤝",
                ],
            },
            {
                id: "meetings",
                nameKey: "emoji.category.business.meetings",
                // 共 18 个：会议安排、讨论、沟通与决议
                emojis: [
                    "📅", "📆", "🕒", "⏰", "🪑", "👥", "🗣️", "💬",
                    "🎙️", "📋", "🖊️", "📽️", "🙋", "👏", "🤔", "🙏",
                    "📢", "📝",
                ],
            },
            {
                id: "documents",
                nameKey: "emoji.category.business.documents",
                // 共 17 个：企业文档、档案、报告与办公资料
                emojis: [
                    "📄", "📑", "🗂️", "📁", "📂", "📃", "🗃️", "🗄️",
                    "🖨️", "📎", "🖇️", "🔖", "📚", "📖", "✍️", "📓",
                    "🧾",
                ],
            },
            {
                id: "finance",
                nameKey: "emoji.category.business.finance",
                // 共 19 个：资金、收支、会计、预算与经营分析
                emojis: [
                    "💰", "💳", "🏦", "🧮", "💵", "💶", "💴", "💷",
                    "💸", "💲", "🪙", "🏧", "🤑", "🧾", "🏷️", "📊",
                    "📉", "📈", "💹",
                ],
            },
            {
                id: "compliance",
                nameKey: "emoji.category.business.compliance",
                // 共 17 个：法律、合同、制度、审计与风险控制
                emojis: [
                    "⚖️", "📜", "✒️", "🖋️", "🔏", "🔐", "🔒", "🛡️",
                    "🏛️", "🗞️", "📚", "🪪", "🧑‍⚖️", "🔍", "🚨", "⛔",
                    "📃",
                ],
            },
            {
                id: "team",
                nameKey: "emoji.category.business.team",
                // 共 20 个：组织架构、人事管理、招聘与团队协作
                emojis: [
                    "👤", "👥", "👨‍💼", "👩‍💼", "🧑‍💼", "🤝",
                    "🧑‍🤝‍🧑", "📣", "🧑‍🏫", "👔", "💼", "🏢",
                    "🪪", "👨‍👩‍👧‍👦", "🫂", "🧑‍🎓", "🧑‍💻",
                    "🧑‍🔧", "🎓", "🗣️",
                ],
            },
            {
                id: "operations",
                nameKey: "emoji.category.business.operations",
                // 共 19 个：供应链、物流、采购、仓储与商业运营
                emojis: [
                    "📦", "🚚", "🚛", "🚢", "✈️", "🏭", "🛒", "📬",
                    "🏪", "🏬", "🛍️", "🚂", "🚜", "🛫", "🛬", "🧳",
                    "🏗️", "🛠️", "📮",
                ],
            },
        ],
    },

    // ========================================================================
    // 4. 市场与传播
    // ========================================================================
    {
        id: "marketing",
        nameKey: "emoji.role.marketing",
        descriptionKey: "emoji.roleDescription.marketing",
        categories: [
            {
                id: "status",
                nameKey: "emoji.category.status",
                // 共 17 个：营销状态、工作反馈、风险与重要提示
                emojis: [
                    "💡", "⚠️", "❗", "❓", "✅", "❌", "🚫", "🔔",
                    "⭐", "🔴", "🟡", "🟢", "💯", "🆕", "👀", "⏳",
                    "❕",
                ],
            },
            {
                id: "branding",
                nameKey: "emoji.category.marketing.branding",
                // 共 17 个：品牌形象、公共传播、媒体渠道与品牌曝光
                emojis: [
                    "📣", "📢", "🎙️", "📡", "📺", "📰", "🌐", "🔊",
                    "📻", "🗞️", "🗣️", "🏷️", "🌍", "📱", "🪧", "📨",
                    "📩",
                ],
            },
            {
                id: "design",
                nameKey: "emoji.category.marketing.design",
                // 共 18 个：创意构思、视觉设计、绘画与设计工具
                emojis: [
                    "🎨", "🖌️", "🖍️", "✏️", "🖋️", "✒️", "🧩", "✨",
                    "🖼️", "📐", "📏", "✂️", "🪡", "🧵", "🪄", "🖊️",
                    "🪞", "🧶",
                ],
            },
            {
                id: "content",
                nameKey: "emoji.category.marketing.content",
                // 共 17 个：文案创作、文章编辑、阅读与内容资料
                emojis: [
                    "✍️", "📝", "📖", "📚", "📄", "🗒️", "📃", "📜",
                    "📓", "📔", "📕", "📗", "📘", "📙", "🔖", "📑",
                    "🗂️",
                ],
            },
            {
                id: "promotion",
                nameKey: "emoji.category.marketing.promotion",
                // 共 17 个：营销活动、促销推广、品牌活动与奖励
                emojis: [
                    "🎯", "🚀", "🔥", "🎁", "📈", "🏅", "🎉", "🎊",
                    "🎟️", "🎫", "🎈", "🏆", "🥳", "🪅", "🧨", "🏵️",
                    "🥂",
                ],
            },
            {
                id: "sales",
                nameKey: "emoji.category.marketing.sales",
                // 共 17 个：客户销售、商品交易、订单与商业转化
                emojis: [
                    "🛒", "💳", "💰", "🧾", "📦", "🔑", "🛍️", "🤝",
                    "💵", "💸", "🏪", "📞", "✉️", "🏧", "🪙", "🧑‍💼",
                    "🏬",
                ],
            },
            {
                id: "analytics",
                nameKey: "emoji.category.marketing.analytics",
                // 共 17 个：市场数据、指标分析、研究与效果评估
                emojis: [
                    "📊", "📉", "🔢", "🧮", "💹", "🔍", "🧠", "🧬",
                    "🧪", "🧫", "🔬", "🧭", "⚖️", "🔣", "🔠", "🔡",
                    "🗃️",
                ],
            },
            {
                id: "media",
                nameKey: "emoji.category.marketing.media",
                // 共 17 个：摄影、视频、音乐、音频与影视制作
                emojis: [
                    "📷", "📸", "🎥", "🎬", "🎞️", "🎧", "🎵", "🎶",
                    "🎤", "🎹", "🎸", "📹", "🎼", "🎭", "🪇", "🥁",
                    "🎻",
                ],
            },
        ],
    },

    // ========================================================================
    // 5. 教育与研究
    // ========================================================================
    {
        id: "education",
        nameKey: "emoji.role.education",
        descriptionKey: "emoji.roleDescription.education",
        categories: [
            {
                id: "status",
                nameKey: "emoji.category.status",
                // 共 17 个：学习进度、状态反馈与重要提示
                emojis: [
                    "💡", "🔥", "⚠️", "❗", "❓",
                    "✅", "❌", "🚫", "🔔", "⭐",
                    "🔴", "🟡", "🟢", "💯", "❕",
                    "🆕", "⏳",
                ],
            },
            {
                id: "learning",
                nameKey: "emoji.category.education.learning",
                // 共 17 个：学习资料、教材、笔记与学习用品
                emojis: [
                    "📚", "📖", "📕", "📗", "📘",
                    "🎓", "✏️", "📝", "📒", "📓",
                    "📔", "🎒", "📏", "📐", "🖊️",
                    "🖍️", "📎",
                ],
            },
            {
                id: "teaching",
                nameKey: "emoji.category.education.teaching",
                // 共 17 个：教师、学生、课堂教学与授课设备
                emojis: [
                    "🏫", "👨‍🏫", "👩‍🏫", "👨‍🎓", "👩‍🎓",
                    "🪑", "🧑‍💻", "📋", "📢", "🎤",
                    "🖥️", "📽️", "🧑‍🏫", "👨‍💻", "👩‍💻",
                    "🧑‍🎓", "🏛️",
                ],
            },
            {
                id: "knowledge",
                nameKey: "emoji.category.education.knowledge",
                // 共 17 个：知识体系、资料归档、文献与信息管理
                emojis: [
                    "🔖", "📑", "🗂️", "📁", "📂",
                    "🗃️", "🗄️", "🏷️", "🗞️", "📜",
                    "📃", "🧾", "🧷", "🗒️", "🪪",
                    "📇", "📦",
                ],
            },
            {
                id: "research",
                nameKey: "emoji.category.education.research",
                // 共 17 个：实验研究、科学仪器、观察与探索
                emojis: [
                    "🔬", "🧪", "🧬", "🧫", "🔭",
                    "🧲", "🧩", "🧯", "⚗️", "🧴",
                    "🧹", "🔍", "🔎", "📡", "🦠",
                    "🧑‍🔬", "🧑‍🚀",
                ],
            },
            {
                id: "science",
                nameKey: "emoji.category.education.science",
                // 共 17 个：数学运算、物理概念、天文与自然科学
                emojis: [
                    "➕", "➖", "✖️", "➗", "🟰",
                    "🧮", "🔢", "♾️", "⚛️", "🌡️",
                    "🪐", "🌍", "🌙", "☀️", "🌋",
                    "🌎", "🌏",
                ],
            },
            {
                id: "achievements",
                nameKey: "emoji.category.education.achievements",
                // 共 17 个：学习成果、竞赛、荣誉与目标达成
                emojis: [
                    "🏆", "🥇", "🥈", "🥉", "🏅",
                    "🎖️", "📊", "📈", "🎯", "🏁",
                    "🥳", "🎉", "🎊", "🧗‍♀️", "🧗‍♂️",
                    "💪", "🎗️",
                ],
            },
            {
                id: "thinking",
                nameKey: "emoji.category.education.thinking",
                // 共 17 个：思考、推理、探索与灵感
                emojis: [
                    "🤔", "🧐", "💭", "🧭", "🌌",
                    "✨", "❔", "🔮", "👀", "🧠",
                    "🕵️‍♂️", "🕵️‍♀️", "🕵️", "🪄", "🪬",
                    "🌀", "🧿",
                ],
            },
        ],
    },

    // ========================================================================
    // 6. 医疗与健康
    // ========================================================================
    {
        id: "medical",
        nameKey: "emoji.role.medical",
        descriptionKey: "emoji.roleDescription.medical",
        categories: [
            {
                id: "status",
                nameKey: "emoji.category.status",
                // 共 17 个：健康状态、异常提示与重要警示
                emojis: [
                    "💡", "🔥", "⚠️", "❗", "❓",
                    "✅", "❌", "🚫", "🔔", "⭐",
                    "🔴", "🟡", "🟢", "💯", "❕",
                    "🆘", "⏳",
                ],
            },
            {
                id: "diagnosis",
                nameKey: "emoji.category.medical.diagnosis",
                // 共 17 个：症状表现、身体不适与病情描述
                emojis: [
                    "🩺", "🌡️", "🤒", "🤕", "😷",
                    "🤧", "🤢", "🤮", "😵", "🥴",
                    "😪", "🥵", "🥶", "🤯", "😰",
                    "😮‍💨", "🫨",
                ],
            },
            {
                id: "treatment",
                nameKey: "emoji.category.medical.treatment",
                // 共 17 个：医疗机构、医护人员、急救与康复治疗
                emojis: [
                    "🏥", "🚑", "👨‍⚕️", "👩‍⚕️", "💉",
                    "🩹", "🛏️", "🦽", "🩼", "🧑‍⚕️",
                    "⚕️", "🩻", "🦯", "🩼", "🧑‍🦽",
                    "🧑‍🦼", "🚨",
                ],
            },
            {
                id: "medication",
                nameKey: "emoji.category.medical.medication",
                // 共 17 个：药品、药剂、医疗耗材与用药管理
                emojis: [
                    "💊", "🧪", "🧴", "🩸", "🧫",
                    "⚗️", "💧", "🌿", "🍵", "🥄",
                    "💉", "🧬", "🧻", "🧷", "🫙",
                    "🧃", "🧂",
                ],
            },
            {
                id: "anatomy",
                nameKey: "emoji.category.medical.anatomy",
                // 共 17 个：人体器官、身体部位与生理结构
                emojis: [
                    "🧠", "🫀", "🫁", "🦴", "🦷",
                    "👁️", "👂", "👃", "👅", "🦵",
                    "🦶", "💪", "❤️", "🦻", "🦾",
                    "🦿", "🫦",
                ],
            },
            {
                id: "examination",
                nameKey: "emoji.category.medical.examination",
                // 共 17 个：医学检查、检验分析、影像与数据记录
                emojis: [
                    "🔬", "📊", "📈", "📉", "🧮",
                    "📋", "🔍", "📝", "📄", "📑",
                    "🗂️", "🖥️", "💻", "📷", "🔎",
                    "🧑‍🔬", "🗃️",
                ],
            },
            {
                id: "wellness",
                nameKey: "emoji.category.medical.wellness",
                // 共 17 个：运动、饮食、睡眠与日常健康习惯
                emojis: [
                    "🧘", "🛌", "🚶", "🏃", "🍎",
                    "🥗", "☀️", "🚴", "🥛", "🥦",
                    "🥕", "🍊", "🍋", "💤", "🏊",
                    "🧗", "🧍",
                ],
            },
            {
                id: "protection",
                nameKey: "emoji.category.medical.protection",
                // 共 17 个：卫生清洁、感染预防与个人防护
                emojis: [
                    "🦠", "🛡️", "🧤", "🥼", "🧼",
                    "🧽", "🧯", "🚿", "🪥", "🧹",
                    "🧺", "🪣", "🧻", "🪒", "🫧",
                    "🧢", "😶‍🌫️",
                ],
            },
        ],
    },
] as const satisfies readonly EmojiRole[];

/**
 * Emoji 角色 ID 类型
 */
export type EmojiRoleId = (typeof emojiRoles)[number]["id"];
