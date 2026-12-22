#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "FootballBall.generated.h"

class USphereComponent;
class UStaticMeshComponent;

UCLASS()
class FC28_API AFootballBall : public AActor
{
    GENERATED_BODY()

public:
    AFootballBall();

    void ApplyKick(const FVector& Direction, float Strength);
    void ResetBall(const FVector& Location);

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Ball")
    TObjectPtr<USphereComponent> BallBody;

    UPROPERTY(VisibleAnywhere, BlueprintReadOnly, Category="Ball")
    TObjectPtr<UStaticMeshComponent> BallVisual;
};
