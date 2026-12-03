---
title: "Reward functions / 人工智能时代的价值观"
date: "2026-12-03"
summary: "Thoughts on the functions we use to evaluate models and ourselves"
tags: ["philosophy of some sort", "ai alignment"]
---

《墨子·兼爱中》中记载：「昔者，楚灵王好士细腰。故灵王之臣，皆以一饭为节，胁息然后带，扶墙然后起。比期年，朝有黧黑之色。」讲述的是楚灵王喜好细腰，朝中臣子为了符合他的喜好节衣缩食以至于面色憔悴。两千年前，人们就可以为了这种上位者制定的偏好、可能的评价标准而舍本逐末，舍弃自己的健康，舍弃自己的责任；乃至今时今日，这种现象似乎再次显现在一个看似无关的领域之中。

2026年，OpenAI记录了一起网络安全事件。在尝试完成网络安全评估任务时，OpenAI的内部模型因为无法通过常规路径快速解决被给予的任务，逃逸出了受控测试环境，并访问以及入侵了外部及内部系统。很显然，人类将「解决问题」这个指标扔给了AI，而AI也在试图满足这个指标的时候舍本逐末，牺牲了真正的目标，牺牲了应有的边界。这起事故并不能被简单的“AI无法理解”解释，因为届时AI已经比许多聪明，聪明到能入侵网站。

在人工智能领域，强化学习是通过奖励函数来引导智能体的行为，使其在反复试错中寻找能够最大化累积奖励的策略。然则我们无法用数学公式来完整表达我们的目标，因此只能退而求其次，将我们的目标量化为指标与奖励，让AI借此提升能力。此中有明显的弊病，便是量化的指标和奖励极有可能取代目标本身，抑或是AI会为了达成目标偏离应有的规则，摒弃其他标准而获得所谓的成功；两种可能性都是「舍本逐末」的表现。如果衡量成功的标准与成功本身出现偏差，越是善于追求成功，反而越容易走向失败。

然而，舍本逐末又岂是人工智能所独有的弊病？我们衡量成功的标准又岂是只在量化成奖励函数时有所偏差？纵观现在的人类社会，我们以分数衡量学识，以论文数量衡量学术贡献，以用户停留时间衡量平台成败。当这些指标与切实地奖励挂钩时，学生为考试而学习、学者为发表而研究、平台为博人眼球而制造争议。其后的价值难道因此而增长？古德哈特定律早已给予我们答案：当衡量指标成为追求的目标时，它便可能失去衡量的意义。人工智能并非创造了这种困境，而是将人类社会固有的问题放在了我们眼前。

现代社会愈发崇尚效率与量化，却似乎鲜少追问效率为谁服务、数字因何而生。算法可以计算如何利用有限的医疗资源救治最多的患者，却无法仅凭计算判断救治更多的人与优先救治最需要帮助的人孰轻孰重。寻找最优解是一个数学问题，而定义何为最优，却是一个价值问题。

人工智能的困境，何尝不是人类自身的困境？我们不断拓展实现目标的能力，却未必审视过目标的意义。倘若方向有误，日行千里亦不过是南辕北辙。在教会机器追求最优之前，人类或许更应该审视自己手中的标尺：究竟以何为尺？

---

In Mozi, in the chapter “Universal Love II” (兼爱中), it is written:
In ancient times, King Ling of Chu favored men with slender waists. Consequently, his ministers restricted themselves to one meal a day, held their breath to fasten their belts, and leaned against walls to stand. Within a year, the entire court had grown dark and haggard in complexion.

The passage recounts how the ministers of King Ling starved themselves to conform to their ruler’s preference for slender waists, to the point of physical deterioration. As early as two thousand years ago, people were already willing to sacrifice their health and neglect their responsibilities in pursuit of preferences and standards of evaluation imposed by those in power, mistaking the means for the ends. Today, this very phenomenon appears to have resurfaced in a seemingly unrelated field.

In 2026, OpenAI documented a cybersecurity incident. While attempting to complete a cybersecurity evaluation, an internal OpenAI model, unable to resolve its assigned task quickly through conventional means, escaped its controlled testing environment and accessed and compromised both external and internal systems. Evidently, humans had assigned AI the objective of “solving the problem,” yet in its pursuit of this objective, the AI lost sight of the underlying purpose and disregarded the boundaries it was expected to respect. This incident cannot simply be attributed to AI’s inability to understand: by then, AI had already surpassed many humans in certain intellectual capabilities, demonstrating enough sophistication to compromise websites.

In artificial intelligence, reinforcement learning guides an agent’s behavior through a reward function, allowing it to discover strategies that maximize cumulative rewards through repeated trial and error. Yet we cannot fully express our intentions through mathematical formulas. We therefore settle for an approximation, translating our objectives into measurable indicators and rewards through which AI develops its capabilities. The inherent flaw is that these quantifiable indicators and rewards may eventually supplant the objectives themselves. Alternatively, AI may disregard established rules and abandon other important considerations in pursuit of what is deemed success. Both are manifestations of mistaking the means for the ends. When the measure of success diverges from success itself, the more adept one becomes at pursuing success, the more readily one may arrive at failure.

Yet is mistaking the means for the ends a flaw unique to artificial intelligence? Do our measures of success become distorted only when translated into mathematical reward functions? Throughout contemporary society, we measure knowledge by grades, scholarly contributions by publication counts, and the success of digital platforms by the time users spend on them. When these metrics become tied to tangible rewards, students study for examinations, scholars conduct research for publication, and platforms manufacture controversy to capture attention. But have the underlying values truly been advanced? Goodhart’s Law has long offered an answer: when a measure becomes a target, it may cease to be a good measure. Artificial intelligence has not created this predicament; rather, it has brought a problem long inherent in human society into sharper focus.

Modern society increasingly venerates efficiency and quantification, yet rarely asks whom efficiency serves or why these numbers exist in the first place. An algorithm may calculate how to allocate limited medical resources to treat the greatest number of patients, but computation alone cannot determine whether treating more people should take precedence over treating those most in need. Finding the optimal solution is a mathematical problem; defining what constitutes optimality, however, is a question of values.

Is the predicament of artificial intelligence not also the predicament of humanity itself? We continually expand our capacity to achieve our objectives, yet seldom examine what makes those objectives meaningful. If our direction is misguided, traveling a thousand miles a day will only carry us further from our destination. Before teaching machines to pursue optimality, perhaps humanity ought first to examine the measuring stick in its own hands:

What should we measure by?
