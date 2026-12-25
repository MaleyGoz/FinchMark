<!-- src/components/widgets/TablePicker.vue — 表格尺寸选择器 -->

<template>
  <!-- 内嵌模式 -->
  <div
    v-if="placement === 'inline'"
    class="bg-white dark:bg-[#252526] border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl p-3 w-[220px]"
  >
    <div class="grid grid-cols-8 gap-1" @mouseleave="resetHover">
      <div v-for="row in 8" :key="`row-${row}`" class="contents">
        <div
          v-for="col in 8"
          :key="`col-${col}`"
          class="w-5 h-5 rounded-sm border transition-colors cursor-pointer"
          :class="getCellClass(row, col)"
          @mouseenter="handleHover(row, col)"
          @click="handleSelect(row, col)"
        ></div>
      </div>
    </div>

    <div
      class="h-6 mt-3 flex items-center justify-center text-sm font-semibold text-gray-800 dark:text-gray-100"
    >
      <span
        v-if="hoverRow === 0 || hoverCol === 0"
        class="text-gray-500 dark:text-gray-400 font-normal"
      >
        插入表格
      </span>

      <span v-else class="text-[#db2274] dark:text-[#f45d9c]">
        {{ hoverRow }} x {{ hoverCol }} 表格
      </span>
    </div>
  </div>

  <!-- 独立浮层模式 -->
  <Teleport v-else to="body">
    <div
      v-show="visible"
      ref="popupRef"
      class="fixed z-[9998]"
      :class="placement === 'left' ? 'pr-2' : ''"
      :style="popupStyle"
      @mouseenter="emit('mouseenter')"
      @mouseleave="emit('mouseleave')"
      @mousedown.stop
      @click.stop
    >
      <div
        class="bg-white dark:bg-[#252526] border border-gray-200 dark:border-gray-700 rounded-xl shadow-2xl p-3 w-[220px]"
      >
        <div class="grid grid-cols-8 gap-1" @mouseleave="resetHover">
          <div v-for="row in 8" :key="`row-${row}`" class="contents">
            <div
              v-for="col in 8"
              :key="`col-${col}`"
              class="w-5 h-5 rounded-sm border transition-colors cursor-pointer"
              :class="getCellClass(row, col)"
              @mouseenter="handleHover(row, col)"
              @click="handleSelect(row, col)"
            ></div>
          </div>
        </div>

        <div
          class="h-6 mt-3 flex items-center justify-center text-sm font-semibold text-gray-800 dark:text-gray-100"
        >
          <span
            v-if="hoverRow === 0 || hoverCol === 0"
            class="text-gray-500 dark:text-gray-400 font-normal"
          >
            插入表格
          </span>

          <span v-else class="text-[#db2274] dark:text-[#f45d9c]">
            {{ hoverRow }} x {{ hoverCol }} 表格
          </span>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import {
  ref,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
} from "vue";

// ================= 类型定义 =================

type Placement = "inline" | "bottom" | "left";

// ================= Props / Events =================

const props = withDefaults(
  defineProps<{
    placement?: Placement;
    trigger?: HTMLElement | null;
    visible?: boolean;
  }>(),
  {
    placement: "inline",
    trigger: null,
    visible: false,
  },
);

const emit = defineEmits<{
  (e: "select", rows: number, cols: number): void;
  (e: "mouseenter"): void;
  (e: "mouseleave"): void;
  (e: "close"): void;
}>();

// ================= 网格状态 =================

const hoverRow = ref(0);
const hoverCol = ref(0);

const handleHover = (row: number, col: number) => {
  hoverRow.value = row;
  hoverCol.value = col;
};

const resetHover = () => {
  hoverRow.value = 0;
  hoverCol.value = 0;
};

const handleSelect = (row: number, col: number) => {
  emit("select", row, col);
  emit("close");
  resetHover();
};

const getCellClass = (row: number, col: number) => {
  if (
    hoverRow.value > 0 &&
    hoverCol.value > 0 &&
    row <= hoverRow.value &&
    col <= hoverCol.value
  ) {
    return "border-[#db2274] bg-[#db2274]/20";
  }

  return "border-gray-400 dark:border-gray-600 bg-transparent hover:bg-gray-50 dark:hover:bg-gray-800";
};

// ================= 浮层定位 =================

const popupRef = ref<HTMLElement | null>(null);

const popupStyle = ref({
  top: "0px",
  left: "0px",
});

const isPopupMode = computed(() => props.placement !== "inline");

const updatePosition = async () => {
  if (!isPopupMode.value || !props.visible || !props.trigger) return;

  await nextTick();

  const trigger = props.trigger;
  const popup = popupRef.value;

  if (!trigger || !popup) return;
  if (getComputedStyle(popup).display === "none") return;

  const triggerRect = trigger.getBoundingClientRect();
  const popupRect = popup.getBoundingClientRect();

  const margin = 8;

  let left: number;
  let top: number;

  if (props.placement === "left") {
    left = Math.max(margin, triggerRect.left - popupRect.width);

    top = Math.max(
      margin,
      Math.min(triggerRect.top, window.innerHeight - popupRect.height - margin),
    );
  } else {
    left = triggerRect.left + triggerRect.width / 2 - popupRect.width / 2;

    left = Math.max(
      margin,
      Math.min(left, window.innerWidth - popupRect.width - margin),
    );

    top = triggerRect.bottom + 8;

    if (top + popupRect.height > window.innerHeight - margin) {
      top = Math.max(margin, triggerRect.top - popupRect.height - 8);
    }
  }

  popupStyle.value = {
    top: `${top}px`,
    left: `${left}px`,
  };
};

// 显示状态、触发元素或定位模式改变时重置状态并重新计算
watch(
  () => [props.visible, props.trigger, props.placement],
  ([visible]) => {
    if (visible) {
      resetHover();
      updatePosition();
    } else {
      resetHover();
    }
  },
  { flush: "post" },
);

// ================= 生命周期 =================

onMounted(() => {
  window.addEventListener("resize", updatePosition);
  window.addEventListener("scroll", updatePosition, true);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", updatePosition);
  window.removeEventListener("scroll", updatePosition, true);
});
</script>
