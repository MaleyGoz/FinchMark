# ferri-pdf 修改说明

为了实现导出PDF功能，我尝试了各种方案，比如Windows的WebView2 PrintToPdf，在Windows上是最完美的，但是无法在macOS和linux使用。还有macOS的系统打印方案，始终与Tauri 2无法完美配合。使用系统内置WebView的打印功能呢，体验又太差了。我还尝试了ironpress方案，但是效果实在是太差了，最终再全面测试后选择ferri-pdf，但是ferri-pdf并不是开箱即用的，有几个问题：

* [x] 行内公式、公式块显示不完整：已通过修改 src\export\exportHTML.ts 解决
* [x] 行内代码里面的中文显示异常：已通过修改 src\export\export.css 解决
* [x] 表格对齐属性丢失：已通过修改 src\export\export.css 解决
* [x] Mermaid块显示不完整：已通过修改 src\export\exportHTML.ts 解决
* [x] 图片无法显示：已通过修改 src\export\export.css 解决
* [x] 极其慢，导出普通PDF都需要十多秒，不可忍受，已通过下面修改解决

### 大幅提升性能：修改了 src-tauri\vendor\ferri-pdf\src\fonts\loading.rs 里面的 embeds_instance函数，跳过subset 预检查。

原始代码

```rust
fn embeds_instance(
    &self,
    id: FontId,
    data: &[u8],
    face: &ttf_parser::Face<'_>,
    variations: &[FontVariation],
) -> bool {
    let Some(entry) = self.face(id) else {
        return true;
    };
    let Some(reference) = data_reference(entry) else {
        return true;
    };
    let key = (
        id,
        variations
        .iter()
        .map(|variation| (variation.tag, variation.value.to_bits()))
        .collect(),
    );
    if let Some(embeds) = self
    .instances
    .lock()
    .unwrap_or_else(PoisonError::into_inner)
    .get(&key)
    {
        return *embeds;
    }
    let embedded = embed_all_glyphs(data, entry.index(), face, variations);
    let embeds = embedded.is_ok();
    if let Err(error) = embedded {
        self.record_failure(
            reference,
            FontError::UnembeddableInstance {
                variations: variations.to_vec(),
                error,
            },
        );
    }
    self.instances
    .lock()
    .unwrap_or_else(PoisonError::into_inner)
    .insert(key, embeds);
    embeds
}
```

替换代码

```rust
fn embeds_instance(
    &self,
    id: FontId,
    _data: &[u8],
    _face: &ttf_parser::Face<'_>,
    _variations: &[FontVariation],
) -> bool {
    // 跳过全量 subset 预检查：
    // - 系统可变字体（Noto Sans SC 等）在非默认 variation 下 subset 要 6s/次
    // - 实际 encode 阶段 writer 会做真正的 subset（writer::encode 里）
    // - 如果字体不可 embed，encode 阶段会报错（可接受的降级）
    let family = self.face(id).map(|e| e.descriptor.family.clone())修改;
}
```