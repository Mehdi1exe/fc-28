#pragma once

#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "FootballGoal.generated.h"

class UBoxComponent;
class UPrimitiveComponent;
class USceneComponent;
class UStaticMeshComponent;

UCLASS()
class FC28_API AFootballGoal : public AActor
{
    GENERATED_BODY()

public:
    AFootballGoal();
    virtual void BeginPlay() override;

    void ConfigureGoal(bool bInBlueScored, float InInsideDirection);

protected:
    UFUNCTION()
    void OnGoalBeginOverlap(UPrimitiveComponent* OverlappedComponent, AActor* OtherActor,
        UPrimitiveComponent* OtherComp, int32 OtherBodyIndex, bool bFromSweep, const FHitResult& SweepResult);

    UFUNCTION()
    void OnGoalEndOverlap(UPrimitiveComponent* OverlappedComponent, AActor* OtherActor,
        UPrimitiveComponent* OtherComp, int32 OtherBodyIndex);

    UPROPERTY(VisibleAnywhere)
    TObjectPtr<USceneComponent> SceneRoot;
    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UBoxComponent> Trigger;
    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UStaticMeshComponent> LeftPost;
    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UStaticMeshComponent> RightPost;
    UPROPERTY(VisibleAnywhere)
    TObjectPtr<UStaticMeshComponent> Crossbar;

    UPROPERTY()
    bool bBlueScored = true;
    UPROPERTY()
    bool bGoalTriggered = false;
    UPROPERTY()
    float InsideDirection = -1.0f;
};
