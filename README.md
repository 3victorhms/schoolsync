# SchoolSync

App pra turma organizar junto as atividades da escola: salas, atividades e provas, calendário, trabalhos em grupo e boletim. Funciona no Android e no navegador (https://ppschoolsync.netlify.app).

O repositório tem as duas partes do projeto:

| Pasta | O que é | Tecnologias |
|---|---|---|
| [`frontend/`](frontend/) | O app (Android e web) | Angular 20, Ionic 8, Capacitor 8 |
| [`api/`](api/) | A API REST | Java 17, Spring Boot 3.5, PostgreSQL |

Pra ver o app funcionando sem instalar nada, tem um [vídeo de demonstração](docs/demonstracao-schoolsync.mp4) de 4min40s, sem áudio, alternando entre o computador e o celular.

Cada pasta tem o próprio README com as instruções pra rodar: [`frontend/README.md`](frontend/README.md) e [`api/README.md`](api/README.md). A documentação (diagramas de casos de uso, de classes e modelo de dados, com o DBML e o SQL do banco) fica em [`docs/`](docs/).

O histórico de commits das duas partes foi mantido. Até a junção, a API ficava no repositório separado [`schoolsync-api`](https://github.com/3victorhms/schoolsync-api).
