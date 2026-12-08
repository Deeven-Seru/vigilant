import { vigilantApi } from '@/vigilant/api/vigilantApiClient';
import {
  StyledVigilantBadge,
  StyledVigilantCard,
  StyledVigilantError,
  StyledVigilantInput,
  StyledVigilantRow,
  StyledVigilantTable,
  VigilantPageShell,
} from '@/vigilant/components/VigilantPageShell';
import { useLingui } from '@lingui/react/macro';
import { useCallback, useEffect, useState } from 'react';
import { type KnowledgeArticleRecord } from 'twenty-shared/types';
import { IconBook } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

export const VigilantKnowledgeBasePage = () => {
  const { t } = useLingui();
  const [articles, setArticles] = useState<KnowledgeArticleRecord[]>([]);
  const [query, setQuery] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Onboarding');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);

  const loadArticles = useCallback(async () => {
    try {
      setError(null);
      setArticles(await vigilantApi.listKnowledge(query || undefined));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t`Failed to load knowledge base`,
      );
    }
  }, [query, t]);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  const handleCreate = async () => {
    if (!title.trim() || !body.trim()) {
      return;
    }

    await vigilantApi.createKnowledge({
      title,
      category,
      body,
      status: 'PUBLISHED',
    });
    setTitle('');
    setBody('');
    await loadArticles();
  };

  return (
    <VigilantPageShell title={t`Knowledge Base`} Icon={IconBook}>
      {error && <StyledVigilantError>{error}</StyledVigilantError>}
      <StyledVigilantCard>
        <StyledVigilantRow>
          <StyledVigilantInput
            placeholder={t`Search articles...`}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Article title`}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Category`}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          />
          <StyledVigilantInput
            placeholder={t`Article content`}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
          <Button
            variant="solid"
            color="blue"
            onClick={() => void handleCreate()}
          >
            {t`Publish Article`}
          </Button>
        </StyledVigilantRow>
      </StyledVigilantCard>

      <StyledVigilantCard>
        <StyledVigilantTable>
          <thead>
            <tr>
              <th>{t`Title`}</th>
              <th>{t`Category`}</th>
              <th>{t`Status`}</th>
              <th>{t`Helpful`}</th>
              <th>{t`Actions`}</th>
            </tr>
          </thead>
          <tbody>
            {articles.map((article) => (
              <tr key={article.id}>
                <td>{article.title}</td>
                <td>{article.category}</td>
                <td>
                  <StyledVigilantBadge
                    tone={article.status === 'PUBLISHED' ? 'accent' : 'neutral'}
                  >
                    {article.status}
                  </StyledVigilantBadge>
                </td>
                <td>{article.helpfulCount}</td>
                <td>
                  <StyledVigilantRow>
                    <Button
                      size="sm"
                      onClick={() =>
                        void vigilantApi
                          .markKnowledgeHelpful(article.id)
                          .then(loadArticles)
                      }
                    >
                      {t`+1 Helpful`}
                    </Button>
                    {article.status !== 'PUBLISHED' && (
                      <Button
                        size="sm"
                        onClick={() =>
                          void vigilantApi
                            .updateKnowledgeStatus(article.id, 'PUBLISHED')
                            .then(loadArticles)
                        }
                      >
                        {t`Publish`}
                      </Button>
                    )}
                  </StyledVigilantRow>
                </td>
              </tr>
            ))}
          </tbody>
        </StyledVigilantTable>
      </StyledVigilantCard>
    </VigilantPageShell>
  );
};
