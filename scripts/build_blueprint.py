"""Build content/blueprint.json from the official AWS AIP-C01 exam guide (EN + ZH markdown in research/exam-guide)."""
import json, re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = root / 'research' / 'exam-guide'
DOM = {
 'D1': {'weight': 31, 'en': 'Foundation Model Integration, Data Management, and Compliance', 'zh': '基础模型集成、数据管理和合规性'},
 'D2': {'weight': 26, 'en': 'Implementation and Integration', 'zh': '实施和集成'},
 'D3': {'weight': 20, 'en': 'AI Safety, Security, and Governance', 'zh': 'AI 安全、保障与监管'},
 'D4': {'weight': 12, 'en': 'Operational Efficiency and Optimization for GenAI Applications', 'zh': '生成式人工智能应用程序的运营效率和优化'},
 'D5': {'weight': 11, 'en': 'Testing, Validation, and Troubleshooting', 'zh': '测试、验证和故障排除'},
}
def parse(text, task_re, skill_re):
    tasks = {}; cur = None
    for line in text.splitlines():
        m = re.match(task_re, line)
        if m: cur = m.group(1); tasks[cur] = {'title': m.group(2).strip().rstrip('.。'), 'skills': {}}; continue
        m = re.match(skill_re, line)
        if m and cur: tasks[cur]['skills'][m.group(1)] = m.group(2).strip()
    return tasks
out = {'source': {'en': 'https://docs.aws.amazon.com/aws-certification/latest/ai-professional-01/ai-professional-01.html',
                  'zh': 'https://docs.aws.amazon.com/zh_cn/aws-certification/latest/ai-professional-01/ai-professional-01.html',
                  'retrieved': '2026-12-06'},
       'exam': {'code': 'AIP-C01', 'questions': 75, 'scored': 65, 'unscored': 10, 'minutes': 180, 'passScaled': 750, 'scaleMin': 100, 'scaleMax': 1000,
                'formats': ['single', 'multiple'], 'costUsd': 300,
                'notes': {'en': 'Multiple response: two or more correct out of five or more options; all must be chosen to earn credit. No penalty for guessing. Compensatory scoring.',
                          'zh': '多选题：在五个或更多选项中有两个或更多正确答案，必须全部选对才能得分。猜答案不扣分。采用补偿评分模型。'}},
       'domains': []}
for i in range(1, 6):
    d = f'D{i}'
    en = parse((src / f'en_ai-professional-01-domain{i}.md').read_text(encoding='utf-8'), r'^## Task (\d\.\d): (.*)', r'^\+ Skill (\d\.\d\.\d): (.*)')
    zh = parse((src / f'zh_ai-professional-01-domain{i}.md').read_text(encoding='utf-8'), r'^## 任务 (\d\.\d)： (.*)', r'^\+ 技能 (\d\.\d\.\d)： (.*)')
    assert en.keys() == zh.keys(), (d, en.keys(), zh.keys())
    tasks = []
    for t in en:
        assert en[t]['skills'].keys() == zh[t]['skills'].keys(), t
        tasks.append({'id': t, 'title': {'en': en[t]['title'], 'zh': zh[t]['title']},
                      'skills': [{'id': s, 'text': {'en': en[t]['skills'][s], 'zh': zh[t]['skills'][s]}} for s in en[t]['skills']]})
    out['domains'].append({'id': d, 'weight': DOM[d]['weight'], 'title': {'en': DOM[d]['en'], 'zh': DOM[d]['zh']}, 'tasks': tasks})
(root / 'content' / 'blueprint.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
print(sum(len(t['skills']) for d in out['domains'] for t in d['tasks']), 'skills', sum(len(d['tasks']) for d in out['domains']), 'tasks')
