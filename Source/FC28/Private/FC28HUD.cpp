#include "FC28HUD.h"
#include "FC28GameMode.h"
#include "Engine/Canvas.h"
#include "Engine/Engine.h"
#include "Kismet/GameplayStatics.h"

void AFC28HUD::DrawHUD()
{
    Super::DrawHUD();
    if (!Canvas || !GEngine || !GetWorld()) return;

    const AFC28GameMode* GameMode = Cast<AFC28GameMode>(UGameplayStatics::GetGameMode(this));
    if (!GameMode) return;

    const int32 ElapsedSeconds = FMath::Max(0, FMath::FloorToInt(GetWorld()->GetTimeSeconds()));
    const FString Clock = FString::Printf(TEXT("%02d:%02d"), ElapsedSeconds / 60, ElapsedSeconds % 60);
    const FString Score = FString::Printf(TEXT("FC 28     BLUE  %d  :  %d  RED     %s"),
        GameMode->GetBlueScore(), GameMode->GetRedScore(), *Clock);

    Canvas->SetDrawColor(FColor(245, 249, 255, 255));
    Canvas->DrawText(GEngine->GetLargeFont(), Score, Canvas->SizeX * 0.5f - 230.0f, 28.0f, 1.0f, 1.0f);
    Canvas->SetDrawColor(FColor(230, 238, 245, 230));
    Canvas->DrawText(GEngine->GetSmallFont(),
        TEXT("WASD Move   SHIFT Sprint   SPACE Pass   F Shoot   E Tackle   Mouse Look"),
        28.0f, Canvas->SizeY - 38.0f, 1.0f, 1.0f);
}
