# API Documentation — Negu English

Base URL: `http://localhost:4000/api/v1`  
Interactive Swagger/OpenAPI UI: `http://localhost:4000/api/docs`

## Endpoints
- **Health:** `GET /health/live`, `GET /health/ready`
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/sessions`, `DELETE /auth/sessions/:id`
- **Users:** `GET /users/me`, `PATCH /users/me`, `GET /users/preferences`, `PATCH /users/preferences`, `DELETE /users/me`
- **Onboarding:** `POST /onboarding`, `GET /onboarding/placement-test`, `POST /onboarding/placement-test`
- **Dashboard & Plan:** `GET /dashboard`, `GET /learning/daily-plan`, `GET /learning/progress`
- **Vocabulary:** `GET /vocabulary`, `GET /vocabulary/categories`, `GET /vocabulary/daily`, `GET /vocabulary/search`, `GET /vocabulary/:id`, `POST /vocabulary/review`, `POST /vocabulary/bookmark`
- **Revision:** `GET /revision/due`, `POST /revision/submit`
- **Curriculum & Lessons:** `GET /curriculum/levels`, `GET /lessons`, `GET /lessons/:id`, `POST /lessons/:id/complete`
- **Grammar:** `GET /grammar`, `GET /grammar/:id`, `GET /grammar/:id/exercises`, `POST /grammar/:id/check`
- **Quizzes:** `GET /quizzes`, `GET /quizzes/:id`, `POST /quizzes/:id/attempt`, `POST /quizzes/:id/submit`
- **Speaking:** `GET /speaking/exercises`, `POST /speaking/transcribe`, `POST /speaking/attempts`, `GET /speaking/attempts`
- **Listening:** `GET /listening/exercises`, `POST /listening/attempts`, `GET /listening/attempts`
- **Conversations:** `GET /conversations/scenarios`, `GET /conversations/sessions`, `POST /conversations/sessions`, `POST /conversations/messages`
- **AI Tutor:** `GET /ai-tutor/status`, `POST /ai-tutor/chat`, `GET /ai-tutor/history`, `DELETE /ai-tutor/sessions/:id`
- **Dictionary & Wordbook:** `GET /dictionary/search`, `GET /wordbook`, `POST /wordbook`, `POST /wordbook/collections`, `DELETE /wordbook/:id`
- **Progress:** `GET /progress`, `GET /achievements`, `GET /streaks`, `GET /notifications`, `PATCH /notifications/:id/read`
- **Admin (RBAC `ADMIN`):** `GET /admin/overview`, `GET /admin/vocabulary`, `POST /admin/vocabulary`, `DELETE /admin/vocabulary/:id`, `GET /admin/curriculum`, `GET /admin/content-review`, `PATCH /admin/content-review/:id`
