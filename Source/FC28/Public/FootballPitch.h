#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "FootballPitch.generated.h"

UCLASS()
class FC28_API AFootballPitch : public AActor
{
    GENERATED_BODY()

public:
    AFootballPitch();
    virtual void BeginPlay() override;

private:
    void CreateBox(const FString& Name, const FVector& Dimensions,
                   const FVector& Location, const FLinearColor& Color, float Yaw = 0.0f);
    void CreateFloodlight(const FString& Name, const FVector& Location);
};
