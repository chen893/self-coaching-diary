//! 数据库迁移

use sea_orm_migration::prelude::*;

pub struct Migrator;

#[async_trait::async_trait]
impl MigratorTrait for Migrator {
    fn migrations() -> Vec<Box<dyn MigrationTrait>> {
        vec![
            Box::new(m20260101_000001_create_tables::Migration),
        ]
    }
}

mod m20260101_000001_create_tables {
    use sea_orm_migration::prelude::*;

    #[derive(DeriveMigrationName)]
    pub struct Migration;

    #[async_trait::async_trait]
    impl MigrationTrait for Migration {
        async fn up(&self, manager: &SchemaManager) -> Result<(), DbErr> {
            // 创建 users 表
            manager
                .create_table(
                    Table::create()
                        .table(Users::Table)
                        .if_not_exists()
                        .col(ColumnDef::new(Users::Id).string().not_null().primary_key())
                        .col(ColumnDef::new(Users::Name).string())
                        .col(ColumnDef::new(Users::CreatedAt).date_time().not_null())
                        .to_owned(),
                )
                .await?;

            // 创建 entries 表
            manager
                .create_table(
                    Table::create()
                        .table(Entries::Table)
                        .if_not_exists()
                        .col(ColumnDef::new(Entries::Id).string().not_null().primary_key())
                        .col(ColumnDef::new(Entries::UserId).string().not_null())
                        .col(ColumnDef::new(Entries::Content).string().not_null())
                        .col(ColumnDef::new(Entries::CreatedAt).date_time().not_null())
                        .col(ColumnDef::new(Entries::StartTime).date_time().not_null())
                        .col(ColumnDef::new(Entries::EndTime).date_time())
                        .col(ColumnDef::new(Entries::Category).string().not_null())
                        .col(ColumnDef::new(Entries::FocusLevel).integer())
                        .col(ColumnDef::new(Entries::Mood).string())
                        .col(ColumnDef::new(Entries::AiConfidence).float())
                        .col(ColumnDef::new(Entries::ManuallyEdited).boolean().not_null().default(false))
                        .foreign_key(
                            ForeignKey::create()
                                .from(Entries::Table, Entries::UserId)
                                .to(Users::Table, Users::Id)
                                .on_delete(ForeignKeyAction::Cascade),
                        )
                        .to_owned(),
                )
                .await?;

            // 创建 entries 索引
            manager
                .create_index(
                    Index::create()
                        .name("idx_entries_user_start")
                        .table(Entries::Table)
                        .col(Entries::UserId)
                        .col(Entries::StartTime)
                        .to_owned(),
                )
                .await?;

            // 创建 coaching_sessions 表
            manager
                .create_table(
                    Table::create()
                        .table(CoachingSessions::Table)
                        .if_not_exists()
                        .col(ColumnDef::new(CoachingSessions::Id).string().not_null().primary_key())
                        .col(ColumnDef::new(CoachingSessions::EntryId).string())  // 可选
                        .col(ColumnDef::new(CoachingSessions::UserId).string().not_null())
                        .col(ColumnDef::new(CoachingSessions::Trigger).string().not_null())
                        .col(ColumnDef::new(CoachingSessions::AiQuestion).string().not_null())
                        .col(ColumnDef::new(CoachingSessions::UserResponse).string())
                        .col(ColumnDef::new(CoachingSessions::AiFollowup).string())
                        .col(ColumnDef::new(CoachingSessions::DistractionCaptured).string())
                        .col(ColumnDef::new(CoachingSessions::CreatedAt).date_time().not_null())
                        .foreign_key(
                            ForeignKey::create()
                                .from(CoachingSessions::Table, CoachingSessions::UserId)
                                .to(Users::Table, Users::Id)
                                .on_delete(ForeignKeyAction::Cascade),
                        )
                        .to_owned(),
                )
                .await?;

            // 创建 distraction_items 表
            manager
                .create_table(
                    Table::create()
                        .table(DistractionItems::Table)
                        .if_not_exists()
                        .col(ColumnDef::new(DistractionItems::Id).string().not_null().primary_key())
                        .col(ColumnDef::new(DistractionItems::UserId).string().not_null())
                        .col(ColumnDef::new(DistractionItems::Name).string().not_null())
                        .col(ColumnDef::new(DistractionItems::Source).string())
                        .col(ColumnDef::new(DistractionItems::Frequency).integer().not_null().default(1))
                        .col(ColumnDef::new(DistractionItems::IsBlocked).boolean().not_null().default(false))
                        .col(ColumnDef::new(DistractionItems::CreatedAt).date_time().not_null())
                        .col(ColumnDef::new(DistractionItems::LastOccurred).date_time().not_null())
                        .foreign_key(
                            ForeignKey::create()
                                .from(DistractionItems::Table, DistractionItems::UserId)
                                .to(Users::Table, Users::Id)
                                .on_delete(ForeignKeyAction::Cascade),
                        )
                        .to_owned(),
                )
                .await?;

            // 创建 daily_reviews 表
            manager
                .create_table(
                    Table::create()
                        .table(DailyReviews::Table)
                        .if_not_exists()
                        .col(ColumnDef::new(DailyReviews::Id).string().not_null().primary_key())
                        .col(ColumnDef::new(DailyReviews::UserId).string().not_null())
                        .col(ColumnDef::new(DailyReviews::Date).date_time().not_null())
                        .col(ColumnDef::new(DailyReviews::AiSummary).string().not_null())
                        .col(ColumnDef::new(DailyReviews::Highlights).string().not_null())
                        .col(ColumnDef::new(DailyReviews::LowPoints).string().not_null())
                        .col(ColumnDef::new(DailyReviews::TotalStudyTime).integer().not_null().default(0))
                        .col(ColumnDef::new(DailyReviews::TotalRestTime).integer().not_null().default(0))
                        .col(ColumnDef::new(DailyReviews::TotalDistractionTime).integer().not_null().default(0))
                        .col(ColumnDef::new(DailyReviews::AverageFocusLevel).float())
                        .col(ColumnDef::new(DailyReviews::OverallScore).integer())
                        .col(ColumnDef::new(DailyReviews::CreatedAt).date_time().not_null())
                        .foreign_key(
                            ForeignKey::create()
                                .from(DailyReviews::Table, DailyReviews::UserId)
                                .to(Users::Table, Users::Id)
                                .on_delete(ForeignKeyAction::Cascade),
                        )
                        .to_owned(),
                )
                .await?;

            // 创建 daily_reviews 唯一索引
            manager
                .create_index(
                    Index::create()
                        .name("idx_daily_reviews_user_date")
                        .table(DailyReviews::Table)
                        .col(DailyReviews::UserId)
                        .col(DailyReviews::Date)
                        .unique()
                        .to_owned(),
                )
                .await?;

            // 创建 plans 表
            manager
                .create_table(
                    Table::create()
                        .table(Plans::Table)
                        .if_not_exists()
                        .col(ColumnDef::new(Plans::Id).string().not_null().primary_key())
                        .col(ColumnDef::new(Plans::UserId).string().not_null())
                        .col(ColumnDef::new(Plans::TargetDate).date_time().not_null())
                        .col(ColumnDef::new(Plans::BigGoal).string().not_null())
                        .col(ColumnDef::new(Plans::MicroSteps).string().not_null())
                        .col(ColumnDef::new(Plans::EnvironmentAdvice).string().not_null())
                        .col(ColumnDef::new(Plans::CreatedAt).date_time().not_null())
                        .col(ColumnDef::new(Plans::Completed).boolean().not_null().default(false))
                        .col(ColumnDef::new(Plans::CompletedAt).date_time())
                        .foreign_key(
                            ForeignKey::create()
                                .from(Plans::Table, Plans::UserId)
                                .to(Users::Table, Users::Id)
                                .on_delete(ForeignKeyAction::Cascade),
                        )
                        .to_owned(),
                )
                .await?;

            // 创建 plans 索引
            manager
                .create_index(
                    Index::create()
                        .name("idx_plans_user_date")
                        .table(Plans::Table)
                        .col(Plans::UserId)
                        .col(Plans::TargetDate)
                        .to_owned(),
                )
                .await?;

            Ok(())
        }

        async fn down(&self, manager: &SchemaManager) -> Result<(), DbErr> {
            manager.drop_table(Table::drop().table(Plans::Table).to_owned()).await?;
            manager.drop_table(Table::drop().table(DailyReviews::Table).to_owned()).await?;
            manager.drop_table(Table::drop().table(DistractionItems::Table).to_owned()).await?;
            manager.drop_table(Table::drop().table(CoachingSessions::Table).to_owned()).await?;
            manager.drop_table(Table::drop().table(Entries::Table).to_owned()).await?;
            manager.drop_table(Table::drop().table(Users::Table).to_owned()).await?;
            Ok(())
        }
    }

    #[derive(Iden)]
    enum Users {
        Table,
        Id,
        Name,
        CreatedAt,
    }

    #[derive(Iden)]
    enum Entries {
        Table,
        Id,
        UserId,
        Content,
        CreatedAt,
        StartTime,
        EndTime,
        Category,
        FocusLevel,
        Mood,
        AiConfidence,
        ManuallyEdited,
    }

    #[derive(Iden)]
    enum CoachingSessions {
        Table,
        Id,
        EntryId,
        UserId,
        Trigger,
        AiQuestion,
        UserResponse,
        AiFollowup,
        DistractionCaptured,
        CreatedAt,
    }

    #[derive(Iden)]
    enum DistractionItems {
        Table,
        Id,
        UserId,
        Name,
        Source,
        Frequency,
        IsBlocked,
        CreatedAt,
        LastOccurred,
    }

    #[derive(Iden)]
    enum DailyReviews {
        Table,
        Id,
        UserId,
        Date,
        AiSummary,
        Highlights,
        LowPoints,
        TotalStudyTime,
        TotalRestTime,
        TotalDistractionTime,
        AverageFocusLevel,
        OverallScore,
        CreatedAt,
    }

    #[derive(Iden)]
    enum Plans {
        Table,
        Id,
        UserId,
        TargetDate,
        BigGoal,
        MicroSteps,
        EnvironmentAdvice,
        CreatedAt,
        Completed,
        CompletedAt,
    }
}
