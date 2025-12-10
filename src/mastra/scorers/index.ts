import { createScorer } from '@mastra/core/scores';

export const toolCallAppropriatenessScorer = createScorer({
  name: 'Tool Call Appropriateness',
  description: 'Evaluates if the agent calls the weather tool appropriately',
  type: 'agent',
})
  .preprocess(({ run }) => {
    const outputMessages = run.output || [];
    // Check for tool results in the data role messages
    const toolResults = outputMessages.filter(m => m.role === 'data');
    return { data: { toolResults, messageCount: outputMessages.length } };
  })
  .generateScore(({ results }) => {
    if (results.preprocessStepResult.data.toolResults.length > 0) return 1;
    return 0.5;
  })
  .generateReason(({ results }) => {
    if (results.preprocessStepResult.data.toolResults.length > 0) {
      return `Agent made ${results.preprocessStepResult.data.toolResults.length} tool call(s)`;
    }
    return 'No tool calls were made';
  });

export const completenessScorer = createScorer({
  name: 'Completeness',
  description: 'Evaluates if the agent response is complete',
  type: 'agent',
})
  .preprocess(({ run }) => {
    const outputMessages = run.output || [];
    const assistantMessages = outputMessages.filter(m => m.role === 'assistant');
    const lastMessage = assistantMessages[assistantMessages.length - 1];
    return { data: { content: lastMessage?.content?.toString() || '' } };
  })
  .generateScore(({ results }) => {
    const length = results.preprocessStepResult.data.content.length;
    if (length > 200) return 1;
    if (length > 100) return 0.8;
    if (length > 50) return 0.6;
    return 0.4;
  })
  .generateReason(({ results }) => {
    return `Response length: ${results.preprocessStepResult.data.content.length} characters`;
  });

export const translationScorer = createScorer({
  name: 'Translation Quality',
  description: 'Evaluates how accurately the agent translates location names when needed',
  type: 'agent',
})
  .preprocess(({ run }) => {
    const outputMessages = run.output || [];
    return {
      data: {
        hasTranslation: outputMessages.some(
          m => m.role === 'assistant' && m.content?.toString().includes('translat'),
        ),
      },
    };
  })
  .generateScore(({ results }) => {
    if (!results.preprocessStepResult.data.hasTranslation) return 1;
    return 0.8;
  })
  .generateReason(({ results }) => {
    if (!results.preprocessStepResult.data.hasTranslation) {
      return 'No translation was needed or performed';
    }
    return 'Translation was performed - manual review recommended';
  });

export const scorers = {
  toolCallAppropriatenessScorer,
  completenessScorer,
  translationScorer,
};
