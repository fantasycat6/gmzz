// D1 数据访问层（Pages Functions 专用，异步 API）
'use strict';

const s = v => String(v ?? '');
export const nowString = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 19);

export async function loadData(env) {
  const bg = await env.DB.prepare('SELECT * FROM backgrounds ORDER BY id LIMIT 1').first();
  const background = bg ? {
    '世界观': bg.world_view || '', '历史背景': bg.history || '',
    '魔药体系': bg.potion_system || '', '重要组织': bg.organizations || ''
  } : {};
  const pathRows = (await env.DB.prepare('SELECT * FROM pathways ORDER BY id').all()).results || [];
  const seqRows = (await env.DB.prepare(`
    SELECT s.* FROM sequences s JOIN pathways p ON p.id = s.pathway_id
    ORDER BY p.id, s.seq_num DESC
  `).all()).results || [];
  const byPath = new Map();
  for (const row of seqRows) {
    if (!byPath.has(row.pathway_id)) byPath.set(row.pathway_id, []);
    byPath.get(row.pathway_id).push({
      '序号': row.seq_num, '名称': row.name,
      '能力': s(row.ability), '主材料': s(row.main_material), '辅助材料': s(row.aux_material),
      '魔药外观': s(row.potion_look), '晋升仪式': s(row.ritual), '扮演守则': s(row.role_rules),
      '非凡特性外观': s(row.feature_look), '神话生物形态': s(row.myth_form)
    });
  }
  const paths = pathRows.map(p => ({
    '名称': p.name, '英文': s(p.english), '别名': s(p.alias), '象征物': s(p.symbol),
    '特点': s(p.feature), '相关人物': s(p.related_chars), '神话生物形态': s(p.myth_form),
    '颜色': p.color || '#4facfe', '序列': byPath.get(p.id) || []
  }));
  return { '背景设定': background, '途径': paths };
}

export const exportData = loadData;

export async function importFromJson(env, data) {
  const stmt = sql => env.DB.prepare(sql);
  const statements = [
    stmt('DELETE FROM sequences'),
    stmt('DELETE FROM pathways'),
    stmt('DELETE FROM backgrounds')
  ];
  const bg = data['背景设定'] || {};
  statements.push(stmt('INSERT INTO backgrounds (world_view, history, potion_system, organizations) VALUES (?, ?, ?, ?)')
    .bind(s(bg['世界观']), s(bg['历史背景']), s(bg['魔药体系']), s(bg['重要组织'])));
  let pid = 0, sid = 0;
  const seqColumns = 'ability, main_material, aux_material, potion_look, ritual, role_rules, feature_look, myth_form';
  const seqKeys = ['能力', '主材料', '辅助材料', '魔药外观', '晋升仪式', '扮演守则', '非凡特性外观', '神话生物形态'];
  for (const p of data['途径'] || []) {
    pid++;
    statements.push(stmt('INSERT INTO pathways (id, name, english, alias, symbol, feature, related_chars, myth_form, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(pid, s(p['名称']), s(p['英文']), s(p['别名']), s(p['象征物']), s(p['特点']), s(p['相关人物']), s(p['神话生物形态']), s(p['颜色'] || '#4facfe')));
    for (const seq of p['序列'] || []) {
      sid++;
      statements.push(stmt(`INSERT INTO sequences (id, pathway_id, seq_num, name, ${seqColumns}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(sid, pid, Number(seq['序号'] ?? 9), s(seq['名称']), ...seqKeys.map(k => s(seq[k]))));
    }
  }
  await env.DB.batch(statements);
}
