#include "FC28GameMode.h"
#include "FootballBall.h"
#include "FootballGoal.h"
#include "FootballPitch.h"
#include "FootballPlayer.h"
#include "FC28HUD.h"
#include "GameFramework/PlayerController.h"
#include "Engine/Engine.h"
#include "Kismet/GameplayStatics.h"

AFC28GameMode::AFC28GameMode()
{
    PlayerControllerClass = APlayerController::StaticClass();
    HUDClass = AFC28HUD::StaticClass();
    DefaultPawnClass = nullptr; // The match setup spawns and possesses the controlled player explicitly.
}

void AFC28GameMode::BeginPlay()
{
    Super::BeginPlay();

    UWorld* World = GetWorld();
    if (!World) return;

    World->SpawnActor<AFootballPitch>(AFootballPitch::StaticClass(), FVector::ZeroVector,
        FRotator::ZeroRotator);

    MatchBall = World->SpawnActor<AFootballBall>(AFootballBall::StaticClass(),
        FVector(0.0f, 0.0f, 120.0f), FRotator::ZeroRotator);

    AFootballGoal* EastGoal = World->SpawnActor<AFootballGoal>(AFootballGoal::StaticClass(),
        FVector(5350.0f, 0.0f, 0.0f), FRotator::ZeroRotator);
    if (EastGoal) EastGoal->ConfigureGoal(true, -1.0f); // Blue attacks toward +X.

    AFootballGoal* WestGoal = World->SpawnActor<AFootballGoal>(AFootballGoal::StaticClass(),
        FVector(-5350.0f, 0.0f, 0.0f), FRotator::ZeroRotator);
    if (WestGoal) WestGoal->ConfigureGoal(false, 1.0f);

    // FIFA-style 4-3-3 starting shapes. All coordinates are centimetres in the 3D world.
    const TArray<FVector> BluePositions = {
        FVector(-4650, 0, 100),
        FVector(-3200, -2350, 100), FVector(-3400, -800, 100),
        FVector(-3400, 800, 100), FVector(-3200, 2350, 100),
        FVector(-1550, -1500, 100), FVector(-1550, 0, 100), FVector(-1550, 1500, 100),
        FVector(450, -1550, 100), FVector(600, 0, 100), FVector(450, 1550, 100)
    };
    const TArray<FVector> RedPositions = {
        FVector(4650, 0, 100),
        FVector(3200, -2350, 100), FVector(3400, -800, 100),
        FVector(3400, 800, 100), FVector(3200, 2350, 100),
        FVector(1550, -1500, 100), FVector(1550, 0, 100), FVector(1550, 1500, 100),
        FVector(-450, -1550, 100), FVector(-600, 0, 100), FVector(-450, 1550, 100)
    };

    AFootballPlayer* UserPlayer = nullptr;
    for (int32 Index = 0; Index < BluePositions.Num(); ++Index)
    {
        const bool bIsUserPlayer = Index == 6;
        AFootballPlayer* Player = World->SpawnActor<AFootballPlayer>(AFootballPlayer::StaticClass(),
            BluePositions[Index], FRotator(0.0f, 0.0f, 0.0f));
        if (Player)
        {
            Player->InitializePlayer(true, !bIsUserPlayer, Index == 9, MatchBall, BluePositions[Index]);
            if (bIsUserPlayer) UserPlayer = Player;
        }
    }

    for (int32 Index = 0; Index < RedPositions.Num(); ++Index)
    {
        AFootballPlayer* Player = World->SpawnActor<AFootballPlayer>(AFootballPlayer::StaticClass(),
            RedPositions[Index], FRotator(0.0f, 180.0f, 0.0f));
        if (Player)
        {
            Player->InitializePlayer(false, true, Index == 9, MatchBall, RedPositions[Index]);
        }
    }

    if (APlayerController* PlayerController = UGameplayStatics::GetPlayerController(this, 0))
    {
        if (UserPlayer) PlayerController->Possess(UserPlayer);
        PlayerController->SetInputMode(FInputModeGameOnly());
        PlayerController->bShowMouseCursor = false;
    }
}

void AFC28GameMode::RegisterGoal(const bool bBlueScored)
{
    if (bBlueScored) ++BlueScore;
    else ++RedScore;

    if (MatchBall)
    {
        MatchBall->ResetBall(FVector(0.0f, 0.0f, 150.0f));
    }

    if (GEngine)
    {
        const FString Message = FString::Printf(TEXT("GOAL!  BLUE %d : %d RED"), BlueScore, RedScore);
        GEngine->AddOnScreenDebugMessage(-1, 3.0f, FColor::Yellow, Message);
    }
}
